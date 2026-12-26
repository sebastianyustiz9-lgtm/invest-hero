import type { ReactNode } from 'react';
import { Icon, type IconName } from '../Icon';
export const Block = ({ icon, title, side, children, className = '' }: { icon: IconName; title: string; side?: ReactNode; children: ReactNode; className?: string }) => <section className={'block ' + className}><header><Icon n={icon} /><h2>{title}</h2>{side}</header>{children}</section>;
