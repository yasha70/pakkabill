import handler from '../../server/routes/support';

// Vercel accepts request bodies up to 4.5 MB (support pictures, cloud backup parts).
export const config = { maxDuration: 60, api: { bodyParser: { sizeLimit: '4.5mb' }, responseLimit: false } };

export default handler;
