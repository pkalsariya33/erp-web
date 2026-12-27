import type { ReactNode } from 'react';
export function PageHeading({ title, children }: { title: string; children: ReactNode }) {
    return (
        <div className="page-heading d-flex flex-wrap align-items-center gap-2 mb-3">
            <h1 className="title mb-0">{title}</h1>
            <div className="d-flex flex-wrap align-items-center justify-content-end gap-2 ms-auto">
                {children}
            </div>
        </div>
    );
}
