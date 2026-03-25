import React from 'react';
import { Mail, MapPin, Globe, Phone, Info } from 'lucide-react';

const AboutUs: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="bg-white p-8 rounded-3xl shadow-sm border border-stone-100">
        <div className="flex items-center space-x-4 mb-6">
          <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center text-green-600">
            <Info className="w-6 h-6" />
          </div>
          <h1 className="text-3xl font-bold text-stone-800">Kuhusu Sisi - Agro Mifugo</h1>
        </div>

        <div className="prose prose-stone max-w-none text-stone-600 leading-relaxed">
          <p>
            Agro Mifugo ni jukwaa la kidijitali lililojitolea kuleta mapinduzi katika sekta ya kilimo na mifugo nchini Tanzania. 
            Tunawaunganisha wakulima, wafugaji, na wataalamu ili kukuza tija na ufanisi katika uzalishaji.
          </p>
          <p>
            Dira yetu ni kuwa kitovu kikuu cha maarifa, huduma za kitaalamu, na soko la uhakika kwa wadau wote wa kilimo na mifugo.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex items-start space-x-4 p-4 bg-stone-50 rounded-2xl border border-stone-100">
            <Mail className="w-6 h-6 text-green-600 shrink-0" />
            <div>
              <p className="text-xs font-bold text-stone-400 uppercase tracking-widest">Barua Pepe</p>
              <p className="text-stone-800 font-medium">ernestmzangwa@gmail.com</p>
            </div>
          </div>

          <div className="flex items-start space-x-4 p-4 bg-stone-50 rounded-2xl border border-stone-100">
            <MapPin className="w-6 h-6 text-green-600 shrink-0" />
            <div>
              <p className="text-xs font-bold text-stone-400 uppercase tracking-widest">Mahali</p>
              <p className="text-stone-800 font-medium">Dodoma, Tanzania</p>
              <p className="text-sm text-stone-500">Dodoma Town, Address: 4116</p>
            </div>
          </div>

          <div className="flex items-start space-x-4 p-4 bg-stone-50 rounded-2xl border border-stone-100">
            <Globe className="w-6 h-6 text-green-600 shrink-0" />
            <div>
              <p className="text-xs font-bold text-stone-400 uppercase tracking-widest">Tovuti</p>
              <a href="https://MifugoDirect.com.direct" target="_blank" rel="noopener noreferrer" className="text-green-600 font-medium hover:underline">
                https://MifugoDirect.com.direct
              </a>
            </div>
          </div>

          <div className="flex items-start space-x-4 p-4 bg-stone-50 rounded-2xl border border-stone-100">
            <Phone className="w-6 h-6 text-green-600 shrink-0" />
            <div>
              <p className="text-xs font-bold text-stone-400 uppercase tracking-widest">Mawasiliano</p>
              <p className="text-stone-800 font-medium">+255 650 361 180 16</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AboutUs;
