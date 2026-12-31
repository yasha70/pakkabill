import handler from '../../server/routes/sync';

// Vercel accepts request bodies up to 4.5 MB (support pictures, cloud backup parts).
export const config = { maxDuration: 30, api: { bodyParser: { sizeLimit: '4.5mb' }, responseLimit: false } };

export default handler;
