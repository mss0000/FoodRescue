import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../app/auth-context';
import { 
  HeartHandshake, 
  ArrowRight, 
  ShieldCheck, 
  Truck, 
  Users, 
  Sparkles, 
  Scale, 
  Clock, 
  Award,
  CheckCircle2,
  ChevronRight
} from 'lucide-react';

export default function Landing() {
  const { user } = useAuth();

  const lifecycleSteps = [
    { step: '01', title: 'Food Donation', role: 'Donor', desc: 'Surplus food listed with quantities, servings, expiry windows, & food safety handling guidelines.' },
    { step: '02', title: 'NGO Verification', role: 'Central NGO', desc: 'Central NGO checks photos and logs food into verified inventory ledger.' },
    { step: '03', title: 'Need-based Allocation', role: 'Smart Engine', desc: 'Rule-based matching algorithm allocates food according to urgent requirements and capacity.' },
    { step: '04', title: 'Volunteer Dispatch', role: 'Logistics', desc: 'Volunteer drivers notified and assigned for pickup with capacity matching.' },
    { step: '05', title: 'Transportation', role: 'Volunteer', desc: 'Pickup confirmation, transit checkpoints, and proof-of-delivery upload.' },
    { step: '06', title: 'Organisation Receipt', role: 'Recipient Org', desc: 'Recipient org confirms quantity received against quantity dispatched.' },
    { step: '07', title: 'Beneficiary Distribution', role: 'Beneficiaries', desc: 'Final meals served to shelters/orphanages and logged for total accountability.' },
  ];

  return (
    <div className="space-y-16 py-4">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-950 via-slate-900 to-emerald-950 text-white p-8 sm:p-12 lg:p-16 shadow-2xl border border-emerald-900/50">
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 bg-brand-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-semibold mb-6">
            <Sparkles className="w-4 h-4 animate-spin" />
            Centralized Food Rescue & Redistribution Network
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
            Bridging the gap between <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-brand-300">surplus food</span> and those in need.
          </h1>
          <p className="mt-6 text-lg sm:text-xl text-slate-300 font-light leading-relaxed">
            SharePlate connects food donors, Central NGO hubs, verified recipient organisations, and volunteers with complete <strong>end-to-end food traceability</strong>.
          </p>

          <div className="mt-8 flex flex-wrap gap-4 items-center">
            <Link
              to="/marketplace"
              className="inline-flex items-center justify-center px-6 py-3.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-sm shadow-lg shadow-brand-500/30 transition transform hover:-translate-y-0.5"
            >
              Browse Surplus Food
              <ArrowRight className="ml-2 w-4 h-4" />
            </Link>
            <Link
              to="/impact"
              className="inline-flex items-center justify-center px-6 py-3.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-white font-semibold text-sm border border-slate-700 transition"
            >
              Explore Impact & Traceability
            </Link>
          </div>
        </div>

        {/* Highlight Stats Row */}
        <div className="mt-12 pt-8 border-t border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-6">
          <div>
            <span className="text-3xl font-extrabold text-emerald-400">100%</span>
            <span className="block text-xs text-slate-400 uppercase tracking-wider font-semibold mt-1">Traceability</span>
          </div>
          <div>
            <span className="text-3xl font-extrabold text-emerald-400">&lt; 3 Hrs</span>
            <span className="block text-xs text-slate-400 uppercase tracking-wider font-semibold mt-1">Urgent Rescue Window</span>
          </div>
          <div>
            <span className="text-3xl font-extrabold text-emerald-400">6 Roles</span>
            <span className="block text-xs text-slate-400 uppercase tracking-wider font-semibold mt-1">Integrated Portals</span>
          </div>
          <div>
            <span className="text-3xl font-extrabold text-emerald-400">Zero</span>
            <span className="block text-xs text-slate-400 uppercase tracking-wider font-semibold mt-1">Edible Food Waste</span>
          </div>
        </div>
      </section>

      {/* 7-Stage Food Lifecycle */}
      <section className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200/80 shadow-xs">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs uppercase font-bold text-brand-600 tracking-wider">The Complete Flow</span>
          <h2 className="text-3xl font-bold text-slate-900 mt-2">7-Step Food Rescue Lifecycle</h2>
          <p className="text-slate-500 text-sm mt-2">
            Every gram of food is tracked from the donor kitchen to the beneficiary plate.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {lifecycleSteps.map((st, i) => (
            <div key={st.step} className="bg-slate-50 rounded-2xl p-6 border border-slate-200/70 hover:border-brand-300 hover:shadow-md transition">
              <div className="flex items-center justify-between mb-4">
                <span className="text-2xl font-black text-brand-600/30">{st.step}</span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-brand-100 text-brand-800">
                  {st.role}
                </span>
              </div>
              <h3 className="font-bold text-slate-900 text-base mb-1">{st.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{st.desc}</p>
            </div>
          ))}
          {/* Quick summary box */}
          <div className="bg-gradient-to-br from-emerald-600 to-brand-700 text-white rounded-2xl p-6 flex flex-col justify-between shadow-md">
            <div>
              <span className="text-xs uppercase tracking-wider font-bold text-emerald-200">Traceability Law</span>
              <h3 className="text-xl font-bold mt-2">Conservation of Mass</h3>
              <p className="text-xs text-emerald-100 mt-2 leading-relaxed">
                Donated = Distributed + Claimed + Remaining + Damaged + Expired. The system prevents over-allocation and maintains an unalterable audit ledger.
              </p>
            </div>
            <Link to="/impact" className="mt-4 text-xs font-bold flex items-center text-white hover:underline">
              View live ledger audit <ChevronRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>
        </div>
      </section>

      {/* Stakeholder Role Portals */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs uppercase font-bold text-brand-600 tracking-wider">Stakeholder Portals</span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">Built for Every Participant</h2>
          </div>
          <p className="text-sm text-slate-500 max-w-md">
            Choose a portal below and sign in with an account for that role. New volunteers can apply for NGO approval.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 hover:shadow-lg transition flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center font-bold text-xl mb-4">
                👨‍🍳
              </div>
              <h3 className="text-lg font-bold text-slate-900">Donors</h3>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Restaurants, caterers, supermarkets, and banquet halls list surplus food, upload photos, set pickup times, and view live status tracking.
              </p>
            </div>
            <Link to="/donor" className="mt-6 text-sm font-semibold text-brand-600 hover:text-brand-700 flex items-center">
              Go to Donor Portal <ArrowRight className="w-4 h-4 ml-1.5" />
            </Link>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 hover:shadow-lg transition flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold text-xl mb-4">
                🏢
              </div>
              <h3 className="text-lg font-bold text-slate-900">Central NGO Control Hub</h3>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Operational command center for inspecting donations, maintaining inventory, smart need-based allocations, volunteer dispatch, and public release.
              </p>
            </div>
            <Link to="/ngo" className="mt-6 text-sm font-semibold text-brand-600 hover:text-brand-700 flex items-center">
              Go to NGO Control Hub <ArrowRight className="w-4 h-4 ml-1.5" />
            </Link>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 hover:shadow-lg transition flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-xl mb-4">
                🏠
              </div>
              <h3 className="text-lg font-bold text-slate-900">Registered Organisations</h3>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Verified orphanages, shelters, and community centers request food, manage beneficiary groups, confirm delivery receipts, and log distributions.
              </p>
            </div>
            <Link to="/organisation" className="mt-6 text-sm font-semibold text-brand-600 hover:text-brand-700 flex items-center">
              Go to Organisation Portal <ArrowRight className="w-4 h-4 ml-1.5" />
            </Link>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 hover:shadow-lg transition flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center font-bold text-xl mb-4">
                🚚
              </div>
              <h3 className="text-lg font-bold text-slate-900">Volunteers</h3>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Transport food safely with vehicle capacity match, task accept/decline, pickup confirmation, and digital proof-of-delivery uploads.
              </p>
            </div>
            <Link to="/volunteer" className="mt-6 text-sm font-semibold text-brand-600 hover:text-brand-700 flex items-center">
              Go to Volunteer Portal <ArrowRight className="w-4 h-4 ml-1.5" />
            </Link>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 hover:shadow-lg transition flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center font-bold text-xl mb-4">
                🛍️
              </div>
              <h3 className="text-lg font-bold text-slate-900">Public Surplus Marketplace</h3>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Local communities and citizens can claim free surplus portions or purchase low-cost items before expiration with reservation codes.
              </p>
            </div>
            <Link to="/marketplace" className="mt-6 text-sm font-semibold text-brand-600 hover:text-brand-700 flex items-center">
              Browse Marketplace <ArrowRight className="w-4 h-4 ml-1.5" />
            </Link>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 hover:shadow-lg transition flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center font-bold text-xl mb-4">
                🛡️
              </div>
              <h3 className="text-lg font-bold text-slate-900">Platform Admin</h3>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Platform governance: verify organizations and volunteers, monitor audit logs, manage user accounts, and resolve complaints.
              </p>
            </div>
            <Link to="/admin" className="mt-6 text-sm font-semibold text-brand-600 hover:text-brand-700 flex items-center">
              Go to Admin Portal <ArrowRight className="w-4 h-4 ml-1.5" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
