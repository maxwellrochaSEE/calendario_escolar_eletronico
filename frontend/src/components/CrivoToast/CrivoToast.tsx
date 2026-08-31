export default function CrivoToast({ onClose }: { onClose: () => void }) {
  return (
    <div className="toast-success" role="status">
      <span>✅ Todas as obrigatoriedades do crivo foram cumpridas. A impressão está liberada.</span>
      <button className="toast-close" onClick={onClose} aria-label="Fechar aviso">
        ×
      </button>
    </div>
  );
}
