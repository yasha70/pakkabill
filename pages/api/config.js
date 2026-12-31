import handler from '../../server/routes/config';

// Vercel accepts request bodies up to 4.5 MB (support pictures, cloud backup parts).
export const config = { api: { bodyParser: { sizeLimit: '4.5mb' }, responseLimit: false } };

export default handler;
