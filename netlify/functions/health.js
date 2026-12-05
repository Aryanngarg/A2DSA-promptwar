import healthHandler from '../../api/health.js';
import { toNetlifyHandler } from '../../lib/netlifyAdapter.js';

export default toNetlifyHandler(healthHandler);
