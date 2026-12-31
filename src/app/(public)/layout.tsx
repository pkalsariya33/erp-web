import { Header, Footer } from './Navigation';
export default function PublicLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="marketing">
            <Header />
            <main>{children}</main>
            <Footer />
        </div>
    );
}
