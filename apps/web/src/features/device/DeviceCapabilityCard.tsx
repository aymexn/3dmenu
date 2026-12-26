'use client';

import type { ArCapabilityReport } from '@/types/ar';

interface DeviceCapabilityCardProps {
  capabilities: ArCapabilityReport;
}

function getModeBadge(mode: ArCapabilityReport['preferredMode'], ready: boolean): string {
  if (!ready) {
    return 'Checking device…';
  }
  switch (mode) {
    case 'webxr':
      return 'WebXR Ready';
    case 'scene-viewer':
      return 'Scene Viewer (ARCore)';
    case 'quick-look':
      return 'Apple AR Quick Look';
    case 'none':
    default:
      return '3D Preview Fallback';
  }
}

export function DeviceCapabilityCard({ capabilities }: DeviceCapabilityCardProps) {
  return (
    <section
      aria-label="AR Device Compatibility"
      className="rounded-[1.75rem] border border-white/[0.1] bg-[#111113] p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-white/55">
            Device AR Path
          </p>
          <p className="mt-1 text-sm font-semibold text-white">
            {getModeBadge(capabilities.preferredMode, capabilities.ready)}
          </p>
        </div>
        <span
          className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${
            capabilities.preferredMode !== 'none'
              ? 'border-[#F5B942]/45 bg-[#F5B942]/12 text-[#F5B942]'
              : 'border-white/15 bg-[#202020] text-white/75'
          }`}
        >
          {capabilities.ready ? capabilities.os.toUpperCase() : '…'}
        </span>
      </div>

      {capabilities.ready && (
        <>
          <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
            <CapabilityPill label="WebXR" supported={capabilities.webXrSupported} />
            <CapabilityPill
              label="Scene Viewer"
              supported={capabilities.sceneViewerLikelySupported}
              tentative={capabilities.sceneViewerLikelySupported}
            />
            <CapabilityPill label="Quick Look" supported={capabilities.quickLookSupported} />
          </dl>

          {capabilities.notes.length > 0 && (
            <ul className="mt-4 space-y-1.5 text-xs leading-relaxed text-white/65">
              {capabilities.notes.map((note) => (
                <li key={note} className="flex gap-2">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#F5B942]" aria-hidden="true" />
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

function CapabilityPill({
  label,
  supported,
  tentative = false,
}: {
  label: string;
  supported: boolean;
  tentative?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#202020]/80 px-2 py-2.5">
      <dt className="text-[11px] text-white/60">{label}</dt>
      <dd
        className={`mt-0.5 text-xs font-semibold ${
          supported ? (tentative ? 'text-[#F5B942]' : 'text-white') : 'text-white/35'
        }`}
      >
        {supported ? (tentative ? 'Likely' : 'Yes') : 'No'}
      </dd>
    </div>
  );
}
