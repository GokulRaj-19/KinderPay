import { Toaster } from 'react-hot-toast'

export default function Providers({ children }) {
  return (
    <>
      {children}
      <Toaster
        position="top-right"
        gutter={8}
        toastOptions={{
          duration: 4000,
          style: {
            background: '#fff',
            color: '#1E293B',
            border: '1px solid #E5E7EB',
            borderRadius: '12px',
            fontSize: '13px',
            fontFamily: '"Inter", system-ui, sans-serif',
            fontWeight: 500,
            boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
            padding: '10px 14px',
          },
          success: {
            iconTheme: { primary: '#16a34a', secondary: '#fff' },
          },
          error: {
            iconTheme: { primary: '#0565FF', secondary: '#fff' },
          },
        }}
      />
    </>
  )
}
