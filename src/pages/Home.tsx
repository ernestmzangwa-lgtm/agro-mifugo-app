import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Users, ShieldCheck, TrendingUp, ArrowRight, Star, MapPin, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import { generateAppIcon } from '../services/iconService';

const Home: React.FC = () => {
  const [appIcon, setAppIcon] = useState<string | null>(null);
  const [iconLoading, setIconLoading] = useState(true);

  useEffect(() => {
    const fetchIcon = async () => {
      try {
        const icon = await generateAppIcon();
        setAppIcon(icon);
      } catch (error) {
        console.error("Failed to generate icon:", error);
      } finally {
        setIconLoading(false);
      }
    };
    fetchIcon();
  }, []);
  const categories = [
    { name: 'Ng\'ombe', count: '1,240+', icon: '🐄', color: 'bg-orange-100 text-orange-700' },
    { name: 'Mbuzi & Kondoo', count: '850+', icon: '🐐', color: 'bg-blue-100 text-blue-700' },
    { name: 'Kuku & Ndege', count: '3,400+', icon: '🐓', color: 'bg-red-100 text-red-700' },
    { name: 'Mazao', count: '2,100+', icon: '🌽', color: 'bg-green-100 text-green-700' },
  ];

  const features = [
    {
      title: 'Soko Salama',
      desc: 'Nunua na uza mifugo na mazao yako kwa usalama ukitumia mfumo wetu wa mkoba.',
      icon: ShieldCheck,
      color: 'text-green-600'
    },
    {
      title: 'Wataalamu wa Mifugo',
      desc: 'Pata ushauri kutoka kwa madaktari wa mifugo waliohitimu na wenye uzoefu.',
      icon: Users,
      color: 'text-blue-600'
    },
    {
      title: 'Bei Bora',
      desc: 'Linganisha bei kutoka kwa wauzaji mbalimbali nchini Tanzania ili kupata dili bora.',
      icon: TrendingUp,
      color: 'text-orange-600'
    }
  ];

  return (
    <div className="space-y-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-[2rem] bg-green-900 text-white p-8 md:p-16">
        <div className="absolute top-0 right-0 w-1/2 h-full opacity-10 pointer-events-none">
          <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" className="w-full h-full fill-current">
            <path d="M44.7,-76.4C58.1,-69.2,69.2,-58.1,76.4,-44.7C83.6,-31.3,86.9,-15.7,85.6,-0.7C84.3,14.2,78.4,28.5,69.8,40.8C61.2,53.1,50,63.5,37.1,70.9C24.2,78.3,9.6,82.7,-5.1,81.5C-19.8,80.3,-34.6,73.5,-47.5,63.9C-60.4,54.3,-71.4,41.9,-77.4,27.7C-83.4,13.5,-84.4,-2.5,-80.7,-17.3C-77,-32.1,-68.6,-45.7,-56.8,-53.6C-45,-61.5,-29.8,-63.7,-16.4,-70.9C-3,-78.1,8.6,-90.3,21.7,-91.3C34.8,-92.3,49.4,-82.1,44.7,-76.4Z" transform="translate(100 100)" />
          </svg>
        </div>
        
        <div className="relative z-10 flex flex-col md:flex-row items-center gap-12">
          <div className="max-w-2xl">
            <motion.h1 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-4xl md:text-6xl font-black leading-tight mb-6"
            >
              Soko la Kidijitali la <span className="text-green-400">Wakulima na Wafugaji</span> Tanzania
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-lg md:text-xl text-green-100 mb-8 leading-relaxed"
            >
              Unganishwa na wanunuzi, wauzaji, na wataalamu wa mifugo nchi nzima. Biashara yako, usalama wako, maendeleo yako.
            </motion.p>
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="flex flex-wrap gap-4"
            >
              <Link to="/marketplace" className="bg-white text-green-900 px-8 py-4 rounded-2xl font-bold text-lg hover:bg-green-50 transition-all flex items-center group">
                Anza Kununua
                <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link to="/profile" className="bg-green-800 text-white border border-green-700 px-8 py-4 rounded-2xl font-bold text-lg hover:bg-green-700 transition-all">
                Uza Bidhaa
              </Link>
            </motion.div>
          </div>

          <motion.div 
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
            className="hidden lg:block w-72 h-72 rounded-[3rem] overflow-hidden shadow-2xl border-4 border-white/20"
          >
            {iconLoading ? (
              <div className="w-full h-full bg-green-800 flex items-center justify-center">
                <Loader2 className="w-10 h-10 text-white animate-spin" />
              </div>
            ) : appIcon ? (
              <img src={appIcon} alt="Agro Mifugo Icon" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <div className="w-full h-full bg-green-800 flex items-center justify-center text-4xl font-bold">AM</div>
            )}
          </motion.div>
        </div>
      </section>

      {/* Categories */}
      <section>
        <div className="flex justify-between items-end mb-8">
          <div>
            <h2 className="text-3xl font-bold text-stone-800">Vipengele Maarufu</h2>
            <p className="text-stone-500 mt-1">Gundua bidhaa bora zaidi katika soko letu</p>
          </div>
          <Link to="/marketplace" className="text-green-600 font-bold hover:underline flex items-center">
            Tazama Zote <ArrowRight className="ml-1 w-4 h-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
          {categories.map((cat, idx) => (
            <motion.div
              key={cat.name}
              whileHover={{ y: -5 }}
              className={cn("p-6 rounded-3xl flex flex-col items-center text-center transition-all cursor-pointer shadow-sm border border-stone-100", cat.color)}
            >
              <span className="text-4xl mb-4">{cat.icon}</span>
              <h3 className="font-bold text-lg">{cat.name}</h3>
              <p className="text-sm opacity-80 mt-1">{cat.count} Tangazo</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {features.map((f, idx) => (
          <div key={f.title} className="bg-white p-8 rounded-3xl border border-stone-100 shadow-sm hover:shadow-md transition-shadow">
            <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center mb-6 bg-stone-50", f.color)}>
              <f.icon className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-stone-800 mb-3">{f.title}</h3>
            <p className="text-stone-500 leading-relaxed">{f.desc}</p>
          </div>
        ))}
      </section>

      {/* Featured Experts */}
      <section className="bg-stone-100 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-16 rounded-[3rem]">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-stone-800">Wataalamu wa Mifugo</h2>
            <p className="text-stone-500 mt-2">Pata ushauri wa kitaalamu kwa afya ya mifugo yako</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white p-6 rounded-3xl shadow-sm flex items-center space-x-4 border border-stone-200">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center text-green-600 font-bold text-xl">
                  D
                </div>
                <div>
                  <h4 className="font-bold text-stone-800">Dr. Juma Kapuya</h4>
                  <p className="text-xs text-stone-500">Mtaalamu wa Ng'ombe wa Maziwa</p>
                  <div className="flex items-center mt-1">
                    <Star className="w-3 h-3 text-yellow-400 fill-current" />
                    <Star className="w-3 h-3 text-yellow-400 fill-current" />
                    <Star className="w-3 h-3 text-yellow-400 fill-current" />
                    <Star className="w-3 h-3 text-yellow-400 fill-current" />
                    <Star className="w-3 h-3 text-yellow-400 fill-current" />
                    <span className="text-[10px] text-stone-400 ml-1">(48)</span>
                  </div>
                </div>
                <Link to="/experts" className="ml-auto p-2 bg-stone-50 rounded-full text-green-600 hover:bg-green-600 hover:text-white transition-colors">
                  <ArrowRight className="w-5 h-5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-green-600 rounded-[2rem] p-8 md:p-12 text-center text-white">
        <h2 className="text-3xl md:text-4xl font-bold mb-6">Je, uko tayari kuanza?</h2>
        <p className="text-green-100 mb-8 max-w-xl mx-auto">Jiunge na maelfu ya wakulima na wafugaji wengine nchini Tanzania leo.</p>
        <Link to="/profile" className="inline-block bg-white text-green-600 px-10 py-4 rounded-2xl font-bold text-lg hover:bg-green-50 transition-all shadow-xl">
          Jisajili Sasa Bure
        </Link>
      </section>
    </div>
  );
};

export default Home;
