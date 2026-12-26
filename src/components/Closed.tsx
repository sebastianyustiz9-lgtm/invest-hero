import { useAccount } from '../state';
/** Aviso cuando administración cerró un módulo. */
export const Closed = ({ id }: { id: string }) => useAccount().closedModules.includes(id) ? <p className="note" role="status">Este módulo está cerrado por administración. Puedes ver tus datos y cerrar lo que tengas abierto, pero no empezar operaciones nuevas.</p> : null;
