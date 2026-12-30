import { createStore } from '../lib/store';

/** Frame yang sedang ditampilkan player. Dipisah dari App supaya tidak me-render ulang semuanya. */
export const playheadStore = createStore(0);
