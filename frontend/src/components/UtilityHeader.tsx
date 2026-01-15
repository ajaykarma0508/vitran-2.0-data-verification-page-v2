import Link from "next/link";

export const UtilityHeader = ({
    title,
    backTitle = '← Dashboard',
    backURL = '/dashboard',
    actionButton = null,
}: {
    title: string;
    backTitle?: string;
    backURL?: string;
    actionButton?: React.ReactNode;
}) => {

    return (
        <header style={{
            background: 'linear-gradient(135deg, #1e40af 0%, #3b82f6 50%, #60a5fa 100%)',
            padding: '20px 40px',
            boxShadow: '0 8px 32px rgba(30, 64, 175, 0.3)',
            position: 'relative',
            zIndex: 1,
            marginBottom: '20px',
        }}>
            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                maxWidth: '1400px',
                margin: '0 auto',
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>

                    <Link
                        href={backURL}
                        style={{
                            background: 'rgba(255, 255, 255, 0.2)',
                            border: 'none',
                            padding: '8px 16px',
                            borderRadius: '8px',
                            color: 'white',
                            cursor: 'pointer',
                            fontSize: '0.9rem',
                            fontWeight: '500',
                            backdropFilter: 'blur(10px)',
                            transition: 'all 0.3s ease',
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.3)';
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)';
                        }}
                    >
                        {backTitle}
                    </Link>

                    <h1 style={{
                        fontSize: '1.8rem',
                        fontWeight: '800',
                        color: 'white',
                        margin: 0,
                        letterSpacing: '-0.02em',
                        textShadow: '0 2px 8px rgba(0,0,0,0.3)'
                    }}>
                        {title}
                    </h1>
                </div>
                {actionButton}
            </div>
        </header>);
}