import Spectrum, { FreqRuler, ToneMeters } from './Spectrum';
import Window from './Window';

/** Big real spectrum analyser (Room, classic view): dark LCD with neon LED bars and a reflection. */
export function SpectrumWindow({ className }: { className?: string }) {
  return (
    <Window title='Spectrum.exe' icon='wave' className={className}>
      <div className='hs-panel'>
        <Spectrum variant='big' className='hs-big' />
        <FreqRuler />
        <ToneMeters />
      </div>
    </Window>
  );
}
