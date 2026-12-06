import { ReactNode, useRef } from 'react';
import { ContentType, MappingMode } from '../types';
import { calculateOverallDimensionMm, formatDimensionMm } from '../utils/canvasRenderer';
import { WallCanvas } from './WallCanvas';
import type { FrontPanelGridRegion } from '../../../types/frontPanelGrid';

interface PreviewCardProps {
  size: number;
  /** configure the live front page 4×4 geometry (same dialog as the Control Deck) */
  onConfigureGrid?: () => void;
  /** how many panels the front page grid configurator exposes */
  gridPanelCount?: number;
  gap: number;
  mode: MappingMode;
  outlines: boolean;
  playing: boolean;
  contentType: ContentType;
  mediaElement: HTMLImageElement | HTMLVideoElement | null;
  resetSignal: number;
  isControlCenterOpen?: boolean;
  onToggleControlCenter?: () => void;
  onShowToast: (message: string) => void;
  /** the second layer — advert cards sequenced over the physical panels */
  advertLayer?: ReactNode;
  /** the front page panel grid configurator output (L1 and L2 share the geometry) */
  regions?: FrontPanelGridRegion[] | null;
  /** uploaded video URL for L1 (null keeps the Live preview artwork) */
  mediaUrl?: string | null;
  /** transport strip that commands the advert layer */
  layerBar?: ReactNode;
}

export function PreviewCard({
  size,
  gap,
  mode,
  outlines,
  playing,
  contentType,
  mediaElement,
  resetSignal,
  onShowToast,
  advertLayer,
  layerBar,
  regions = null,
  mediaUrl = null,
}: PreviewCardProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);

  const handleFullscreen = () => {
    if (!document.fullscreenElement) {
      const stageEl = stageRef.current;
      if (stageEl && stageEl.requestFullscreen) {
        stageEl.requestFullscreen().catch(() => {
          onShowToast('Fullscreen is not available here');
        });
      } else {
        onShowToast('Fullscreen is not available here');
      }
    } else {
      document.exitFullscreen().catch(() => {
        onShowToast('Fullscreen is not available here');
      });
    }
  };

  const fullDimension = formatDimensionMm(calculateOverallDimensionMm(size, gap));

  return (
    <section className="min-w-0 flex flex-col border border-led-border bg-led-card rounded-[8px] overflow-hidden shadow-[0_16px_50px_#0006]">
      {layerBar}

      <div
        ref={stageRef}
        id="stage"
        className="stage-backdrop mx-[15px] my-[15px] border border-[#252b27] min-h-[480px] max-[1050px]:min-h-[420px] max-[760px]:min-h-[380px] max-[400px]:min-h-[320px] flex-1 relative flex items-center justify-center overflow-hidden"
      >
        <button
          type="button"
          onClick={handleFullscreen}
          title="Fullscreen"
          aria-label="Fullscreen preview"
          className="absolute top-[12px] right-[14px] z-[2] bg-[#1a1e1f]/80 hover:bg-[#1a1e1f] text-[#cbd1cb] border border-[#34393a] hover:border-[#9aac80] rounded-[6px] py-[2px] px-[6px] text-[16px] leading-[22px] cursor-pointer focus-visible:outline-2 focus-visible:outline-led-lime focus-visible:outline-offset-2 transition-colors"
        >
          ⛶
        </button>
        <div className="w-[min(75%,470px)] max-[760px]:w-[min(75%,430px)] max-[400px]:w-[80%] aspect-square relative drop-shadow-[0_18px_20px_#0009]">
          <WallCanvas
            size={size}
            gap={gap}
            mode={mode}
            outlines={outlines}
            playing={playing}
            contentType={contentType}
            mediaElement={mediaElement}
            resetSignal={resetSignal}
            regions={regions}
            mediaUrl={mediaUrl}
          />
          {advertLayer}
        </div>

        <div className="absolute bottom-[15px] left-[17px] right-[17px] flex justify-between items-center text-[#757f77] tracking-[1px] text-[9px] font-bold z-[1] pointer-events-none">
          <span className="uppercase">L1 Live preview · L2 choreography · preview only</span>
          <span>
            {fullDimension} × {fullDimension} MM
          </span>
        </div>
      </div>
    </section>
  );
}
