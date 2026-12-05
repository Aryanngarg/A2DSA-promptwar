import solveBinaryHandler from '../../api/solve-binary.js';
import { toNetlifyHandler } from '../../lib/netlifyAdapter.js';

export default toNetlifyHandler(solveBinaryHandler);
