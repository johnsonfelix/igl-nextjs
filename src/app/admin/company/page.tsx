'use client';

import React, { Suspense, useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import {
  Search,
  MapPin,
  Building,
  Star,
  CheckCircle,
  Trash2,
  Edit3,
  UserCheck,
  UserX,
  Calendar,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { getPaginationPages } from '@/app/lib/pagination';


interface Media { id: string; url: string; type?: string; }
interface Location {
  id?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  zipCode?: string;
  port?: string;
}

type CompanyStatus = 'LIVE' | 'BLOCKLISTED' | 'SUSPENDED';

interface Company {
  id: string;
  memberId: string;
  memberType?: string | null;
  purchasedMembership?: string | null;
  sector?: string | null;
  name: string;
  website?: string | null;
  established?: string | null;
  size?: string | null;
  about?: string | null;
  memberSince?: string | null;
  location?: Location | null;
  logoUrl?: string | null;
  isVerified: boolean;
  isActive: boolean;
  createdAt?: string; 
  status?: CompanyStatus; 
  services?: string[];      
  partners?: string[];
  certificates?: string[];
  media?: Media[];
  activities?: string[];
}


const getMembershipYears = (memberSince?: string | null) => {
  if (!memberSince) return 0;
  const d = new Date(memberSince);
  if (isNaN(d.getTime())) return 0;
  const diff = Date.now() - d.getTime();
  return Math.floor(diff / (1000 * 3600 * 24 * 365));
};

const MembershipBadge = ({ type, isVerified }: { type?: string | null, isVerified?: boolean }) => {
  const baseStyle = 'rounded-full px-3 py-1 text-xs font-medium flex items-center gap-1.5';
  if (isVerified) {
    return (
      <span className={`${baseStyle} bg-green-100 text-green-800`}>
        <CheckCircle size={14} /> Verified Member
      </span>
    );
  }
  if (!type) return null;
  const styleMap: Record<string, string> = {
    'IGLA Elite': 'bg-blue-100 text-blue-800',
    'IGLA Premium': 'bg-yellow-100 text-yellow-800',
    'IGLA Projects': 'bg-purple-100 text-purple-800',
    'IGLA Dangerous Goods': 'bg-red-100 text-red-800',
  };
  const style = styleMap[type] ?? 'bg-cyan-100 text-cyan-800';
  return <span className={`${baseStyle} ${style}`}>{type}</span>;
};

const StatusBadge = ({ status }: { status?: CompanyStatus }) => {
  const s = status ?? 'LIVE';
  const base = 'rounded-full px-3 py-1 text-xs font-medium flex items-center gap-1.5';
  if (s === 'LIVE') {
    return <span className={`${base} bg-green-100 text-green-800`}>Live</span>;
  } else if (s === 'BLOCKLISTED') {
    return <span className={`${base} bg-red-100 text-red-800`}>Blocklisted</span>;
  } else {
    return <span className={`${base} bg-yellow-100 text-yellow-800`}>Suspended</span>;
  }
};


export default function AdminCompaniesListPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center"><div className="h-12 w-12 animate-spin rounded-full border-4 border-gray-200 border-t-indigo-600" /></div>}>
      <AdminCompaniesListContent />
    </Suspense>
  );
}

function AdminCompaniesListContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentPage = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);

  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({});

  
  const [country, setCountry] = useState('All');
  const [city, setCity] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [memberId, setMemberId] = useState('');
  const [port, setPort] = useState('');
  const [sortByDate, setSortByDate] = useState(false); // Changed from newlyRegistered
  const [totalPages, setTotalPages] = useState(1);
  const [totalCompanies, setTotalCompanies] = useState(0);
  const itemsPerPage = 10;

  const updatePage = (nextPage: number) => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('admin_company_page', String(nextPage));
    }
    const params = new URLSearchParams(searchParams.toString());
    if (nextPage > 1) {
      params.set('page', String(nextPage));
    } else {
      params.delete('page');
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('admin_company_page', String(currentPage));
    }
  }, [currentPage]);

  const tabs = ['Company Name', 'Member ID'];
  const [activeTab, setActiveTab] = useState<string>('Company Name');

  
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [selectedCompanyForUpdate, setSelectedCompanyForUpdate] = useState<Company | null>(null);
  const [membershipPlans, setMembershipPlans] = useState<any[]>([]);
  const [newMembershipType, setNewMembershipType] = useState('');

  // Fetch plans on mount
  useEffect(() => {
    fetch('/api/membership-plans')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setMembershipPlans(data);
      })
      .catch(err => console.error('Failed to load plans', err));
  }, []);

  
  const renderAddButton = () => (
    <Link
      href="/admin/company/create"
      className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700 shadow-md font-semibold transition"
    >
      <span className="text-xl">+</span> Add Company
    </Link>
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCompanies();
    }, 400); 
    return () => clearTimeout(timer);
    
  }, [country, city, companyName, memberId, port, sortByDate, currentPage]);

  const buildQuery = () => {
    const params: Record<string, string> = {};

    if (country && country !== 'All') params.country = country;
    if (city) params.city = city;
    if (companyName) params.name = companyName;
    if (memberId) params.memberId = memberId;
    if (port) params.port = port;
    if (sortByDate) params.sortByRegistration = 'true';

    
    params.limit = String(itemsPerPage);
    params.offset = String((currentPage - 1) * itemsPerPage);

    
    
    params.statuses = 'LIVE,BLOCKLISTED,SUSPENDED';
    params.includeInactive = '1';

    const qs = new URLSearchParams(params).toString();
    return `/api/companies/search${qs ? `?${qs}` : ''}`;
  };

  async function fetchCompanies() {
    setLoading(true);
    setError(null);
    try {
      const url = buildQuery();
      const res = await fetch(url, { cache: 'no-store' }); 
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      const json = await res.json();
      
      const data = Array.isArray(json) ? json : (json.data || []);
      setCompanies(data);
      setTotalPages(Math.max(1, json.totalPages || 1));
      setTotalCompanies(typeof json.total === 'number' ? json.total : data.length);
    } catch (err) {
      setCompanies([]);
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  const countryOptions = useMemo(() => ['All', 'India', 'United States', 'China', 'United Kingdom'], []);

  const setCompanyActionLoading = (companyId: string, val: boolean) => {
    setActionLoading(prev => ({ ...prev, [companyId]: val }));
  };

  

  
  async function handleToggleVerify(company: Company) {
    const companyId = company.id;
    setCompanyActionLoading(companyId, true);
    try {
      const res = await fetch(`/api/admin/companies/${companyId}/verify`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isVerified: !company.isVerified }),
      });
      if (!res.ok) {
        const txt = await res.text().catch(() => `Verify toggle failed: ${res.status}`);
        throw new Error(txt);
      }
      const updatedPartial: Partial<Company> = await res.json();
      setCompanies(prev =>
        prev.map(c => {
          if (c.id !== companyId) return c;
          return {
            ...c,
            ...updatedPartial,
            location: (updatedPartial as any).location ?? c.location,
            media: (updatedPartial as any).media ?? c.media,
          } as Company;
        })
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : String(err));
    } finally {
      setCompanyActionLoading(companyId, false);
    }
  }

  
  async function handleToggleActive(company: Company) {
    const companyId = company.id;
    
    const confirmMsg = company.isActive ? 'Deactivate this company? It will remain in the system but become inactive.' : 'Enable this company?';
    if (!confirm(confirmMsg)) return;

    setCompanyActionLoading(companyId, true);
    try {
      const res = await fetch(`/api/admin/companies/${companyId}/toggle-active`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !company.isActive }),
      });
      if (!res.ok) {
        const txt = await res.text().catch(() => `Toggle active failed: ${res.status}`);
        throw new Error(txt);
      }
      const updatedPartial: Partial<Company> = await res.json();
      setCompanies(prev =>
        prev.map(c => {
          if (c.id !== companyId) return c;
          return {
            ...c,
            ...updatedPartial,
            location: (updatedPartial as any).location ?? c.location,
            media: (updatedPartial as any).media ?? c.media,
          } as Company;
        })
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : String(err));
    } finally {
      setCompanyActionLoading(companyId, false);
    }
  }

  
  async function handleDeleteCompany(company: Company) {
    if (!confirm(`Are you sure you want to DELETE "${company.name}"? This action cannot be undone.`)) return;

    const companyId = company.id;
    setCompanyActionLoading(companyId, true);
    try {
      const res = await fetch(`/api/admin/companies/${companyId}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const txt = await res.text().catch(() => `Delete failed: ${res.status}`);
        throw new Error(txt);
      }
      
      setCompanies(prev => prev.filter(c => c.id !== companyId));
      alert('Company deleted successfully.');
    } catch (err) {
      alert(err instanceof Error ? err.message : String(err));
      setCompanyActionLoading(companyId, false);
    }
  }

  
  function openMembershipModal(company: Company) {
    setSelectedCompanyForUpdate(company);
    setNewMembershipType(company.purchasedMembership || '');
    setShowMemberModal(true);
  }

  // Submit Membership Update
  async function submitMembershipUpdate() {
    if (!selectedCompanyForUpdate) return;
    const companyId = selectedCompanyForUpdate.id;

    setCompanyActionLoading(companyId, true);
    try {
      const res = await fetch(`/api/admin/companies/${companyId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ purchasedMembership: newMembershipType }),
      });
      if (!res.ok) throw new Error('Failed to update membership');

      const updatedPartial = await res.json();
      setCompanies(prev => prev.map(c => c.id === companyId ? { ...c, ...updatedPartial, location: (updatedPartial as any).location ?? c.location, media: (updatedPartial as any).media ?? c.media } as Company : c));

      setShowMemberModal(false);
      setSelectedCompanyForUpdate(null);
    } catch (err) {
      alert('Update failed');
    } finally {
      setCompanyActionLoading(companyId, false);
    }
  }

  
  async function handleChangeStatus(company: Company, newStatus: CompanyStatus) {
    const companyId = company.id;
    setCompanyActionLoading(companyId, true);
    try {
      const res = await fetch(`/api/admin/companies/${companyId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) {
        const txt = await res.text().catch(() => `Status update failed: ${res.status}`);
        throw new Error(txt);
      }
      const updatedPartial: Partial<Company> = await res.json();
      setCompanies(prev =>
        prev.map(c => {
          if (c.id !== companyId) return c;
          return {
            ...c,
            ...updatedPartial,
            location: (updatedPartial as any).location ?? c.location,
            media: (updatedPartial as any).media ?? c.media,
          } as Company;
        })
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : String(err));
    } finally {
      setCompanyActionLoading(companyId, false);
    }
  }

  
  const renderSearchInputs = () => {
    const inputClass = "w-full rounded-lg border-gray-300 p-3 text-sm focus:ring-teal-500 focus:border-teal-500 transition shadow-sm";
    switch (activeTab) {
      case 'Company Name':
        return <input type="text" name="companyName" placeholder="Enter Company Name" value={companyName} onChange={(e) => { setCompanyName(e.target.value); if (currentPage !== 1) updatePage(1); }} className={`${inputClass} lg:col-span-2`} />;
      case 'Member ID':
        return <input type="text" name="memberId" placeholder="Enter Member ID" value={memberId} onChange={(e) => { setMemberId(e.target.value); if (currentPage !== 1) updatePage(1); }} className={`${inputClass} lg:col-span-2`} />;
      default:
        return null;
    }
  };

  
  return (
    <div className="min-h-screen bg-gray-50">
      <main className="container mx-auto p-4 md:p-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800">Companies Management</h1>
          {renderAddButton()}
        </div>

        {}
        <div className="mb-8 p-6 rounded-2xl bg-gradient-to-br from-teal-50 via-cyan-50 to-light-blue-50 border border-gray-200 shadow-sm">
          <div className="flex border-b border-gray-200 mb-4">
            {tabs.map(t => (
              <button
                key={t}
                onClick={() => setActiveTab(t)}
                className={`px-4 py-2 font-semibold text-sm transition-colors duration-300 ${activeTab === t
                  ? 'border-b-2 border-teal-500 text-teal-600'
                  : 'text-gray-500 hover:text-teal-500'
                  }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[1fr,auto] items-center gap-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-center">
              {renderSearchInputs()}
            </div>
            <button onClick={fetchCompanies} className="flex h-12 w-12 items-center justify-center rounded-lg bg-teal-600 text-white hover:bg-teal-700 transition-all shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500">
              <Search size={22} />
            </button>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              onClick={() => {
                setSortByDate(!sortByDate);
                if (currentPage !== 1) updatePage(1);
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-all ${sortByDate
                ? 'bg-teal-600 text-white border-teal-600 shadow-md ring-2 ring-teal-200'
                : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50 hover:border-teal-400'
                }`}
            >
              {sortByDate && <CheckCircle size={16} />}
              Sort by Registration
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr,340px] gap-8">
          <div className="space-y-5">
            {loading && (
              <div className="flex h-64 items-center justify-center">
                <div className="h-16 w-16 animate-spin rounded-full border-4 border-t-4 border-gray-200 border-t-teal-500"></div>
              </div>
            )}
            {error && <div className="text-red-600 p-4 bg-red-50 rounded-lg border border-red-200">{error}</div>}
            {!loading && !error && companies.length === 0 && (
              <div className="text-gray-500 p-8 bg-white rounded-lg border text-center">No companies found. Try adjusting your search criteria.</div>
            )}

            {!loading && companies.length > 0 && companies.map(company => {
              const logoUrl = company.logoUrl || company.media?.find(m => m.type === 'LOGO')?.url || null;
              const memberYears = getMembershipYears(company.memberSince ?? undefined);
              const displayLocation = `${company.location?.city || ''}${company.location?.country ? `, ${company.location.country}` : ''}`.trim();
              const isActionLoading = !!actionLoading[company.id];

              return (
                <div key={company.id} className="group flex flex-col md:flex-row gap-5 rounded-xl border bg-white p-5 shadow-sm hover:shadow-xl hover:border-teal-200 transition-all duration-300 overflow-hidden">
                  <div className="flex-shrink-0 flex md:flex-col items-center gap-4">
                    <div className="relative h-24 w-24 flex-shrink-0 border-2 border-gray-100 rounded-lg p-1.5 bg-white shadow-inner">
                      {logoUrl ? (
                        <Image unoptimized src={logoUrl} alt={`${company.name} logo`} fill style={{ objectFit: 'contain' }} className="rounded-md" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center rounded-lg bg-gray-50 text-gray-400">
                          <Building size={40} />
                        </div>
                      )}
                    </div>
                    {memberYears > 0 && (
                      <div className="flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                        <Star size={14} className="text-amber-500" />
                        {memberYears} Year{memberYears > 1 ? 's' : ''} Member
                      </div>
                    )}
                  </div>

                  <div className="flex-grow flex flex-col">
                    <div className="flex items-start justify-between">
                      <div>
                        <Link href={`/company/details/${company.id}`}>
                          <h2 className="text-lg font-bold text-gray-800 group-hover:text-teal-600 transition-colors">{company.name}</h2>
                        </Link>
                        <p className="text-sm text-gray-500 flex items-center gap-1.5 mt-1">
                          <MapPin size={14} />
                          {displayLocation || '—'}
                        </p>
                        {company.createdAt && (
                          <p className="text-sm text-gray-500 flex items-center gap-1.5 mt-1">
                            <Calendar size={14} />
                            Registered: {new Date(company.createdAt).toLocaleDateString()}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-2 mt-4">
                          <StatusBadge status={company.status} />
                          {company.isVerified && <MembershipBadge isVerified={true} />}
                          <MembershipBadge type={company.purchasedMembership ?? undefined} />
                          {company.services?.slice(0, 2).map(spec => <MembershipBadge key={spec} type={spec} />)}
                        </div>
                      </div>

                      {/* Admin action buttons */}
                      <div className="flex flex-col items-end gap-2">
                        <div className="flex items-center gap-2">
                          <Link href={`/admin/company/${company.id}`} className="inline-flex items-center gap-2 rounded-lg bg-white border px-3 py-2 text-sm font-medium hover:bg-gray-50 focus:outline-none">
                            <Edit3 size={16} /> Edit
                          </Link>

                          <button
                            onClick={() => handleToggleVerify(company)}
                            disabled={isActionLoading}
                            className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium focus:outline-none border ${company.isVerified ? 'bg-white hover:bg-gray-50' : 'bg-teal-600 text-white hover:bg-teal-700'}`}
                            title={company.isVerified ? 'Unverify company' : 'Verify company'}
                          >
                            {company.isVerified ? <UserX size={16} /> : <UserCheck size={16} />}
                            {company.isVerified ? 'Unverify' : 'Verify'}
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => openMembershipModal(company)}
                            disabled={isActionLoading}
                            className="inline-flex items-center gap-2 rounded-lg bg-white border px-3 py-2 text-sm font-medium hover:bg-gray-50 focus:outline-none"
                          >
                            Update Type
                          </button>

                          <button
                            onClick={() => handleToggleActive(company)}
                            disabled={isActionLoading}
                            className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium focus:outline-none border ${company.isActive ? 'bg-white hover:bg-gray-50' : 'bg-yellow-600 text-white hover:bg-yellow-700'}`}
                          >
                            {company.isActive ? 'Deactivate' : 'Enable'}
                          </button>

                          <button
                            onClick={() => handleDeleteCompany(company)}
                            disabled={isActionLoading}
                            className="inline-flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 text-red-700 px-3 py-2 text-sm font-medium hover:bg-red-100 focus:outline-none"
                            title="Delete Company"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>

                        {/* Status selector */}
                        <div className="flex items-center gap-2 mt-1">
                          <select
                            value={company.status ?? 'LIVE'}
                            onChange={(e) => {
                              const newStatus = e.target.value as CompanyStatus;
                              if (!confirm(`Change status of "${company.name}" to ${newStatus}?`)) {
                                // revert visually by re-fetching (cheap)
                                fetchCompanies();
                                return;
                              }
                              handleChangeStatus(company, newStatus);
                            }}
                            disabled={isActionLoading}
                            className="rounded-lg border px-3 py-2 text-sm bg-white"
                            title="Change company status"
                          >
                            <option value="LIVE">Live</option>
                            <option value="BLOCKLISTED">Blocklisted</option>
                            <option value="SUSPENDED">Suspended</option>
                          </select>
                        </div>

                        {isActionLoading && <div className="text-xs text-gray-500 mt-1">Working...</div>}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Pagination Controls */}
            {!loading && companies.length > 0 && (
              <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mt-8 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                <div className="text-sm text-gray-600">
                  Page <span className="font-bold text-gray-900">{currentPage}</span> of{' '}
                  <span className="font-bold text-gray-900">{totalPages}</span>
                  {totalCompanies > 0 && (
                    <span className="text-gray-400 ml-2">({totalCompanies} companies)</span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 flex-wrap justify-center">
                  <button
                    onClick={() => {
                      updatePage(Math.max(1, currentPage - 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    disabled={currentPage === 1}
                    className="px-3 py-2 rounded-lg border bg-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 text-gray-600 transition flex items-center gap-1 text-sm font-medium"
                    title="Previous Page"
                  >
                    <ChevronLeft size={16} />
                    Prev
                  </button>

                  {getPaginationPages(currentPage, totalPages).map((item, idx) =>
                    item === '...' ? (
                      <span key={`ellipsis-${idx}`} className="px-2 text-gray-400 select-none">
                        ...
                      </span>
                    ) : (
                      <button
                        key={item}
                        onClick={() => {
                          updatePage(item);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className={`min-w-[36px] h-9 px-2 rounded-lg flex items-center justify-center text-sm font-bold transition-all ${
                          currentPage === item
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
                        }`}
                      >
                        {item}
                      </button>
                    )
                  )}

                  <button
                    onClick={() => {
                      updatePage(Math.min(totalPages, currentPage + 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    disabled={currentPage === totalPages}
                    className="px-3 py-2 rounded-lg border bg-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 text-gray-600 transition flex items-center gap-1 text-sm font-medium"
                    title="Next Page"
                  >
                    Next
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right column placeholder - you can add filters/stats here */}
          <aside className="hidden lg:block">
            <div className="sticky top-24 space-y-4">
              <div className="rounded-lg bg-white p-4 border shadow-sm">
                <h3 className="text-sm font-semibold text-gray-700">Filters</h3>
                <p className="text-xs text-gray-500 mt-2">Use the search controls above to filter companies.</p>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Membership Update Modal */}
      {showMemberModal && selectedCompanyForUpdate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h3 className="text-xl font-bold mb-4">Update Membership</h3>
            <p className="text-sm text-gray-500 mb-4">Select a new membership plan for <span className="font-semibold">{selectedCompanyForUpdate.name}</span>.</p>

            <div className="space-y-3">
              <select
                className="w-full border rounded-lg p-2"
                value={newMembershipType}
                onChange={(e) => setNewMembershipType(e.target.value)}
              >
                <option value="">-- Select Plan --</option>
                {membershipPlans.map(plan => (
                  <option key={plan.id} value={plan.name}>{plan.name} ({plan.price ? `$${plan.price}` : 'Free'})</option>
                ))}
                {}
                {membershipPlans.length === 0 && (
                  <>
                    <option value="IGLA Elite">IGLA Elite</option>
                    <option value="IGLA Premium">IGLA Premium</option>
                    <option value="IGLA Projects">IGLA Projects</option>
                    <option value="IGLA Dangerous Goods">IGLA Dangerous Goods</option>
                  </>
                )}
              </select>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowMemberModal(false)}
                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={submitMembershipUpdate}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
