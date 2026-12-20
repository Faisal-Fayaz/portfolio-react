import sidekick from '@/assets/artifacts/sidekick.png';
import blackbox from '@/assets/artifacts/blackbox-report.png';
import blackboxDemo from '@/assets/artifacts/blackbox-demo.gif';
import quantprobe from '@/assets/artifacts/quantprobe.png';
import tooldrift from '@/assets/artifacts/tooldrift-demo.gif';
import ionstorm from '@/assets/artifacts/ionstorm.png';
import wildRoads from '@/assets/artifacts/wild-roads.png';
import simulator from '@/assets/artifacts/system-design-sim.png';
import repropack from '@/assets/artifacts/repropack.png';
import genesis from '@/assets/artifacts/genesis-nebula.png';

interface Media {
  image?: string;
  demo?: string;
  alt: string;
}

export const artifacts: Record<string, Media> = {
  sidekick: { image: sidekick, alt: 'Sidekick command-line help' },
  blackbox: {
    image: blackbox,
    demo: blackboxDemo,
    alt: 'Blackbox replay report with changes between two runs',
  },
  quantprobe: { image: quantprobe, alt: 'QuantProbe model quantization diagnostics' },
  tooldrift: { demo: tooldrift, alt: 'Tooldrift comparing two MCP tool lists' },
  IONSTORM: { image: ionstorm, alt: 'IONSTORM arcade game' },
  'wild-roads': { image: wildRoads, alt: 'Wild Roads browser game' },
  'system-design-simulator': { image: simulator, alt: 'A distributed system in the 3D simulator' },
  'repropack-cli': { image: repropack, alt: 'Repropack terminal output' },
  genesis: { image: genesis, alt: 'A procedural nebula created in Genesis' },
};
