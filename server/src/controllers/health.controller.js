/**
 * Health check controller.
 * Returns basic service status without exposing sensitive configuration.
 */
export function getHealth(req, res) {
  res.status(200).json({
    status: 'ok',
    service: 'ai-learning-companion-server',
    timestamp: new Date().toISOString(),
  });
}
