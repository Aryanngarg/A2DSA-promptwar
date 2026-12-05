import samplesHandler from '../../api/samples.js';
import { toNetlifyHandler } from '../../lib/netlifyAdapter.js';

export default toNetlifyHandler(samplesHandler);
