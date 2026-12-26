import { Hero } from '../components/home/Hero';
import { Join } from '../components/home/Join';
import { Markets } from '../components/home/Markets';
import { Modules } from '../components/home/Modules';
import { NewsSection } from '../components/home/NewsSection';
import { Ranking } from '../components/home/Ranking';
export const Home = () => <div className="home"><Hero /><Modules /><div className="blocks trio"><NewsSection /><Ranking /><Markets /></div><Join /></div>;
