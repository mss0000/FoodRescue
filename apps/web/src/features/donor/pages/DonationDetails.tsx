import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { donationService } from '../../../services/donation.service';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { TraceabilityTimeline } from '../../../components/ui/TraceabilityTimeline';
import { 
  ArrowLeft, 
  MapPin, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  ShieldCheck, 
  Calendar, 
  Utensils 
} from 'lucide-react';

export default function DonationDetails() {
  const { id } = useParams<{ id: string }>();
  const [donation, setDonation] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      donationService
        .getOne(id)
        .then(setDonation)
        .catch(() => {
          // Fallback mock
          setDonation({
            id,
            foodName: 'Assorted Gourmet Sandwiches & Wraps',
            category: 'SANDWICHES',
            quantity: 80,
            unit: 'MEALS',
            numberOfServings: 80,
            foodType: 'VEG',
            status: 'PARTIALLY_ALLOCATED',
            pickupAddress: 'Tech Park Cafe, Block 4, Whitefield',
            expiryAt: new Date(Date.now() + 7200000).toISOString(),
            foodHandlingNotes: 'Keep chilled below 5°C. Clean containers only.',
            description: 'Vegetable club sandwiches, falafel hummus wraps, and grilled paneer rolls.',
            isUrgent: true,
            createdAt: new Date(Date.now() - 3600000).toISOString(),
          });
        })
        .finally(() => setLoading(false));
    }
  }, [id]);

  if (loading) {
    return <div className="p-12 text-center text-slate-400 text-xs">Loading donation details...</div>;
  }

  if (!donation) {
    return (
      <div className="p-8 text-center">
        <p className="text-slate-500 text-sm">Donation not found.</p>
        <Link to="/donor" className="text-brand-600 text-xs font-semibold mt-2 inline-block">
          Return to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link
        to="/donor"
        className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
      >
        <ArrowLeft className="w-3.5 h-3.5 mr-1" /> Back to Dashboard
      </Link>

      <div className="bg-white rounded-3xl p-8 border border-slate-200/80 shadow-xs space-y-8">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-900">{donation.foodName}</h1>
              <StatusBadge status={donation.status} size="lg" />
            </div>
            <p className="text-xs text-slate-400 mt-1 font-mono">ID: {donation.id}</p>
          </div>

          <div className="text-right">
            <span className="text-xs text-slate-400 block">Total Servings</span>
            <span className="text-3xl font-extrabold text-slate-900">
              {donation.quantity} {donation.unit}
            </span>
          </div>
        </div>

        {/* Traceability Flow Stepper */}
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
            Real-time Food Journey
          </h2>
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
            <TraceabilityTimeline status={donation.status} />
          </div>
        </div>

        {/* Detailed Info Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Food Specification
            </h3>
            <div className="p-4 bg-slate-50 rounded-xl space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Category:</span>
                <span className="font-semibold text-slate-800">{donation.category}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Dietary Type:</span>
                <span className="font-semibold text-slate-800">{donation.foodType || 'Vegetarian'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Servings Count:</span>
                <span className="font-semibold text-slate-800">{donation.numberOfServings || donation.quantity} people</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Urgency Level:</span>
                <span className={`font-bold ${donation.isUrgent ? 'text-rose-600' : 'text-slate-700'}`}>
                  {donation.isUrgent ? 'URGENT RESCUE (<3h)' : 'NORMAL'}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Logistics & Safety
            </h3>
            <div className="p-4 bg-slate-50 rounded-xl space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Pickup Location:</span>
                <span className="font-semibold text-slate-800 text-right">{donation.pickupAddress}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Expiry Window:</span>
                <span className="font-semibold text-rose-700">
                  {donation.expiryAt ? new Date(donation.expiryAt).toLocaleString() : 'N/A'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Handling Guidelines:</span>
                <span className="font-semibold text-slate-800 text-right">{donation.foodHandlingNotes || 'Standard safety packaging'}</span>
              </div>
            </div>
          </div>
        </div>

        {donation.description && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-xs">
            <span className="font-bold text-slate-700 block mb-1">Donor Description:</span>
            <p className="text-slate-600">{donation.description}</p>
          </div>
        )}

        <div className="pt-4 border-t border-slate-100 flex justify-between items-center text-xs text-slate-400">
          <span>Submitted on: {new Date(donation.createdAt).toLocaleString()}</span>
          <Link
            to="/impact"
            className="text-brand-600 font-semibold hover:underline"
          >
            Inspect network-wide audit ledger →
          </Link>
        </div>
      </div>
    </div>
  );
}
