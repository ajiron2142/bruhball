// Works the loops out away from the picture, so the rat never stutters.
import { BEDS, render } from './beds.js';
onmessage = e => { const bed = BEDS.find(b => b.id === e.data), d = render(bed); postMessage({ id: bed.id, d }, [d.buffer]); };
