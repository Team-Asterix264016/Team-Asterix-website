import { Router } from 'express';
import mongoose from 'mongoose';
import multer from 'multer';
import BlogPost from '../models/BlogPost.js';
import { createAgentAuth, parseAgentKeys } from '../middleware/agentAuth.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { isImageKitConfigured, uploadToImageKit } from '../lib/imagekit.js';
import { imageExtension, parseAgentPost } from '../lib/agentBlog.js';
import { slugify, toListItem } from '../lib/blog.js';
import { applyStatus, keepSingleFeatured, requireDb, sendSaveError, withBody } from './blog.js';

/* Lets remote AI agents write Horizon posts with an API key instead of an admin
   sign-in. Agents see and change only the posts made under their own name, and
   cannot delete. Mounted at /api/blog/agent.
   public/blog-agent-api.md is the reference agents follow; keep the two in step. */
const router = Router();

const SITE_URL = 'https://asterix-website.vercel.app';
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

const imageUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_IMAGE_BYTES, files: 1 } });

router.use(
    createRateLimiter({
        windowMs: 10 * 60 * 1000,
        max: 100,
        message: 'Too many requests. Wait for the number of seconds in the Retry-After header.'
    }),
    createAgentAuth(parseAgentKeys(process.env.BLOG_AGENT_KEYS))
);

const publicUrl = (post) => (post.status === 'published' ? `${SITE_URL}/blog/${post.slug}` : null);
const listItem = (post) => ({ ...toListItem(post), url: publicUrl(post) });
const fullPost = (post) => ({ ...withBody(post), url: publicUrl(post) });

async function findOwn(req, res) {
    const post = mongoose.isValidObjectId(req.params.id)
        ? await BlogPost.findOne({ _id: req.params.id, agent: req.agent.name })
        : null;
    if (!post) res.status(404).json({ error: 'No post with this id was created with your key.' });
    return post;
}

async function save(post, { doc, status, scheduledFor }, req) {
    post.set(doc);
    applyStatus(post, status, scheduledFor);
    await post.save();
    await keepSingleFeatured(post);
    // Read by the WhatsApp activity alert, which names who changed the blog.
    req.user = { name: `AI agent ${req.agent.name}` };
}

// GET /api/blog/agent/posts — this agent's posts in every status, without bodies.
router.get('/posts', requireDb, async (req, res) => {
    try {
        const posts = await BlogPost.find({ agent: req.agent.name }).sort({ createdAt: -1 }).lean();
        return res.json({ posts: posts.map(listItem) });
    } catch (err) {
        console.error('Error listing agent posts:', err);
        return res.status(500).json({ error: 'Failed to load the posts' });
    }
});

// GET /api/blog/agent/posts/:id — one of this agent's posts with its body.
router.get('/posts/:id', requireDb, async (req, res) => {
    try {
        const post = await findOwn(req, res);
        return post ? res.json({ post: fullPost(post) }) : undefined;
    } catch (err) {
        console.error('Error loading agent post:', err);
        return res.status(500).json({ error: 'Failed to load the post' });
    }
});

// POST /api/blog/agent/posts — create a post (draft unless status says otherwise).
router.post('/posts', requireDb, async (req, res) => {
    const parsed = parseAgentPost(req.body);
    if (parsed.error) return res.status(400).json({ error: parsed.error, field: parsed.field });
    try {
        const post = new BlogPost({ agent: req.agent.name });
        await save(post, parsed, req);
        return res.status(201).json({ post: fullPost(post) });
    } catch (err) {
        return sendSaveError(res, err);
    }
});

// PATCH /api/blog/agent/posts/:id — change only the fields sent.
router.patch('/posts/:id', requireDb, async (req, res) => {
    try {
        const post = await findOwn(req, res);
        if (!post) return undefined;
        const parsed = parseAgentPost(req.body, post.toObject());
        if (parsed.error) return res.status(400).json({ error: parsed.error, field: parsed.field });
        await save(post, parsed, req);
        return res.json({ post: fullPost(post) });
    } catch (err) {
        return sendSaveError(res, err);
    }
});

// POST /api/blog/agent/images — multipart field "image", or JSON { data: <base64>, fileName }.
router.post(
    '/images',
    (req, res, next) =>
        imageUpload.single('image')(req, res, (err) => {
            if (!err) return next();
            const tooBig = err.code === 'LIMIT_FILE_SIZE';
            return res.status(tooBig ? 413 : 400).json({ error: tooBig ? 'Image is larger than 15 MB.' : err.message });
        }),
    async (req, res) => {
        const base64 = typeof req.body?.data === 'string' ? req.body.data.replace(/^data:[^,]*,/, '') : '';
        const buffer = req.file?.buffer || Buffer.from(base64, 'base64');
        if (!buffer.length) {
            return res.status(400).json({ error: 'Send the image as multipart field "image", or as base64 in JSON field "data".' });
        }
        if (buffer.length > MAX_IMAGE_BYTES) return res.status(413).json({ error: 'Image is larger than 15 MB.' });
        const extension = imageExtension(buffer);
        if (!extension) return res.status(400).json({ error: 'The file is not a JPEG, PNG, WebP or GIF image.' });
        if (!isImageKitConfigured()) {
            return res.status(503).json({ error: 'Image storage (ImageKit) is not configured on the server.' });
        }
        try {
            const name = String(req.body?.fileName || req.file?.originalname || '').replace(/\.[^.]*$/, '');
            const image = await uploadToImageKit({
                fileBuffer: buffer,
                fileName: `${slugify(name) || 'blog-image'}.${extension}`,
                folder: '/asterix/blog',
                tags: ['asterix', 'blog', 'ai-agent'],
                useUniqueFileName: true
            });
            return res.status(201).json({ url: image.url, width: image.width, height: image.height });
        } catch (err) {
            console.error('Agent image upload failed:', err.message);
            return res.status(502).json({ error: 'Upload to image storage failed. Try again.' });
        }
    }
);

export default router;
