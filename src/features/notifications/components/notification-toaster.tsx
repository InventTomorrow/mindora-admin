'use client';

import { Icons } from '@/components/icons';
import { Toaster } from '@/components/ui/sonner';

export function NotificationToaster() {
  return (
    <Toaster
      className='admin-toaster'
      position='top-right'
      offset={{ top: 68, right: 20 }}
      mobileOffset={{ top: 60, left: 12, right: 12 }}
      richColors
      closeButton
      toastOptions={{ closeButtonAriaLabel: 'Dismiss notification' }}
      icons={{
        success: <Icons.toastSuccess aria-hidden='true' size={18} />,
        error: <Icons.toastError aria-hidden='true' size={18} />,
        warning: <Icons.toastWarning aria-hidden='true' size={18} />,
        info: <Icons.toastInfo aria-hidden='true' size={18} />,
        close: <Icons.close aria-hidden='true' size={16} />
      }}
    />
  );
}
