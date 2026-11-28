import type { DomAuditReport } from '@/core/runtime/previewAudit'

/**
 * Port between the store/agent layer and the mounted preview iframe bridge. `ui/preview/Preview.tsx` registers the real
 * implementations (`requestAudit`, `requestScreenshot`) on mount, so `store/*` never imports from `ui/*` (layering law).
 */
export interface PreviewBridgePort {
  requestAudit: (timeoutMs?: number) => Promise<DomAuditReport | null>
  requestScreenshot: (timeoutMs?: number) => Promise<string | null>
}
let port: PreviewBridgePort | null = null
export const registerPreviewBridge = (p: PreviewBridgePort | null) => { port = p }
export const getPreviewBridge = (): PreviewBridgePort | null => port
