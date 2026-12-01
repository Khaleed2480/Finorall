import Modal  from './Modal'
import Button from './Button'

interface ConfirmModalProps {
  open:        boolean
  onClose:     () => void
  onConfirm:   () => void
  title:       string
  message:     string
  confirmLabel?: string
  loading?:    boolean
  variant?:    'danger' | 'primary'
}

export default function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  loading      = false,
  variant      = 'danger',
}: ConfirmModalProps) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <div className="space-y-4">
        <p className="text-sm text-dark-500">{message}</p>
        <div className="flex gap-3">
          <Button
            variant="secondary"
            onClick={onClose}
            className="flex-1"
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            variant={variant}
            onClick={onConfirm}
            loading={loading}
            className="flex-1"
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
