"use client";

import { useState, useRef, useEffect } from "react";
import { InvoiceTemplate } from "@/app/components/InvoiceTemplate";
import { Plus, Trash2, Download, Save, ArrowLeft, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { SearchableSelect } from "@/app/components/ui/SearchableSelect";

export default function CreateInvoicePage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        invoiceNumber: "", // Will be auto-populated
        date: new Date().toISOString().split("T")[0],
        currency: "USD",
        isAutoFilled: false,
        companyId: "", // Added for Order creation
        lockedFields: [] as string[],
        customerDetails: {
            name: "",
            email: "",
            companyName: "",
            designation: "",
            address: "",
            memberId: "",
            phoneNumber: "",
            taxNumber: "",
            gstNumber: "",
            postalCode: "",
        },
        items: [
            { name: "", quantity: 1, price: 0, originalPrice: 0, total: 0, isCustom: false, productId: "", productType: "" },
        ],
    });

    const componentRef = useRef<HTMLDivElement>(null);
    const previewContainerRef = useRef<HTMLDivElement>(null);
    const [previewScale, setPreviewScale] = useState(1);

    useEffect(() => {
        const updateScale = () => {
            if (!previewContainerRef.current) return;
            const availableWidth = previewContainerRef.current.clientWidth - 32;
            const a4WidthPx = 794; // 210mm at 96 DPI
            if (availableWidth > 0) {
                setPreviewScale(Math.min(1, availableWidth / a4WidthPx));
            }
        };
        updateScale();
        const observer = new ResizeObserver(updateScale);
        if (previewContainerRef.current) {
            observer.observe(previewContainerRef.current);
        }
        window.addEventListener("resize", updateScale);
        return () => {
            observer.disconnect();
            window.removeEventListener("resize", updateScale);
        };
    }, []);

    const [companies, setCompanies] = useState<any[]>([]);
    const [products, setProducts] = useState<any[]>([]);

    useEffect(() => {
        // Fetch next invoice number
        fetch('/api/admin/invoices/next')
            .then(res => res.json())
            .then(data => {
                if (data.invoiceNumber) {
                    setFormData(prev => ({ ...prev, invoiceNumber: data.invoiceNumber }));
                }
            })
            .catch(err => console.error("Failed to fetch next invoice ID", err));

        
        fetch('/api/admin/companies')
            .then(res => res.json())
            .then(data => {
                if (Array.isArray(data)) {
                    setCompanies(data);
                }
            })
            .catch(err => console.error("Failed to fetch companies", err));

        
        Promise.all([
            fetch('/api/admin/tickets').then(r => r.json()),
            fetch('/api/admin/sponsor-types').then(r => r.json())
        ]).then(([tickets, sponsors]) => {
            const combined = [
                ...(Array.isArray(tickets) ? tickets.map((t: any) => ({ ...t, type: 'Ticket' })) : []),
                ...(Array.isArray(sponsors) ? sponsors.map((s: any) => ({ ...s, type: 'Sponsor' })) : [])
            ];
            setProducts(combined);
        }).catch(err => console.error("Failed to fetch products", err));

    }, []);

    const handleCompanySelect = (companyId: string) => {
        if (!companyId) return;

        const company = companies.find(c => c.id === companyId);
        if (company) {
            const loc = company.location || {};
            const details = {
                name: loc.contactPerson || company.directors || "",
                email: loc.email || "",
                companyName: company.name,
                designation: loc.contactPersonDesignation || company.designation || "",
                memberId: company.memberId,
                address: [loc.address, loc.city, loc.state, loc.country].filter(Boolean).join(", "),
                phoneNumber: loc.mobile || loc.phone || "",
                taxNumber: company.taxNumber || "",
                postalCode: loc.zipCode || "",
            };

            const locked = Object.keys(details).filter(key => !!details[key as keyof typeof details]);

            setFormData(prev => ({
                ...prev,
                isAutoFilled: true,
                companyId: company.id,
                lockedFields: locked,
                customerDetails: {
                    ...prev.customerDetails,
                    ...details
                }
            }));
        }
    };

    const handleClearAutoFill = () => {
        setFormData(prev => ({
            ...prev,
            isAutoFilled: false,
            companyId: "",
            lockedFields: [],
            customerDetails: {
                name: "",
                email: "",
                companyName: "",
                designation: "",
                address: "",
                memberId: "",
                phoneNumber: "",
                taxNumber: "",
                gstNumber: "",
                postalCode: "",
            }
        }));
    };

    const handleInvoiceNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData(prev => ({ ...prev, invoiceNumber: e.target.value }));
    };

    const handleCustomerChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        let { name, value } = e.target;

        // Restrict to numbers only for Phone Number and Postal Code
        if (name === 'phoneNumber' || name === 'postalCode') {
            value = value.replace(/\D/g, '');
        }

        setFormData((prev) => ({
            ...prev,
            customerDetails: { ...prev.customerDetails, [name]: value },
        }));
    };

    const handleItemChange = (index: number, field: string, value: any) => {
        const newItems = [...formData.items];
        // @ts-ignore
        newItems[index][field] = value;

        // Auto calculate total for item
        if (field === "quantity" || field === "price") {
            newItems[index].total = newItems[index].quantity * newItems[index].price;
        }

        setFormData((prev) => ({ ...prev, items: newItems }));
    };

    const addItem = () => {
        setFormData((prev) => ({
            ...prev,
            items: [...prev.items, { name: "", quantity: 1, price: 0, originalPrice: 0, total: 0, isCustom: false, productId: "", productType: "" }],
        }));
    };

    const removeItem = (index: number) => {
        setFormData((prev) => ({
            ...prev,
            items: prev.items.filter((_, i) => i !== index),
        }));
    };

    const calculateGrandTotal = () => {
        return formData.items.reduce((acc, item) => acc + item.total, 0);
    };

    const handleSave = async (redirect = true) => {
        try {
            setLoading(true);
            const baseT = calculateGrandTotal();
            const cgst = Math.round(baseT * 0.09);
            const sgst = Math.round(baseT * 0.09);
            const finalAmount = formData.currency === 'INR' ? Math.round(baseT) + cgst + sgst : Math.round(baseT);
            const payload = {
                ...formData,
                totalAmount: finalAmount
            };

            const res = await fetch('/api/admin/invoices', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!res.ok) throw new Error('Failed to save');

            toast.success('Invoice saved successfully');
            if (redirect) {
                router.push('/admin/invoice');
            }
            return true;
        } catch (error) {
            toast.error('Failed to save invoice');
            console.error(error);
            return false;
        } finally {
            setLoading(false);
        }
    };

    const handleDownload = async () => {
        // Auto-save before download
        const saved = await handleSave(false);
        if (!saved) return;

        if (!componentRef.current) return;

        try {
            // Dynamic import to avoid SSR issues
            const html2pdf = (await import('html2pdf.js')).default;

            const opt = {
                margin: 0,
                filename: `Invoice-${formData.invoiceNumber}.pdf`,
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: {
                    scale: 2,
                    useCORS: true,
                    onclone: (clonedDoc: Document) => {
                        const scaler = clonedDoc.getElementById('invoice-preview-scaler');
                        if (scaler) {
                            scaler.style.transform = 'none';
                            scaler.style.width = '210mm';
                        }
                    }
                },
                jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
            };

            // @ts-ignore
            html2pdf().set(opt).from(componentRef.current).save();

            // Redirect after download (optional, but consistent with behavior)
            // router.push('/admin/invoice'); 
        } catch (error) {
            console.error("Download failed", error);
            toast.error("Failed to download PDF");
        }
    };

    const currencies = ["USD", "EUR", "GBP", "AUD", "CAD", "SGD", "INR", "THB", "RMB"];

    return (
        <div className="flex flex-col lg:flex-row gap-5 xl:gap-8 min-h-[calc(100vh-80px)] lg:h-[calc(100vh-80px)] w-full min-w-0">
            {}
            <div className="w-full lg:w-[46%] xl:w-1/2 min-w-0 lg:overflow-y-auto pr-0 lg:pr-3 pb-10 lg:pb-20">
                <div className="flex items-center gap-4 mb-6">
                    <button onClick={() => router.back()} className="p-2 hover:bg-gray-100 rounded-full">
                        <ArrowLeft className="w-5 h-5 text-gray-600" />
                    </button>
                    <h1 className="text-2xl font-bold text-gray-800">New Invoice</h1>
                </div>

                {}
                <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm mb-4">
                    <div className="flex justify-between items-center mb-2">
                        <label className="text-sm font-bold text-gray-700">Auto-fill from Company</label>
                        {formData.isAutoFilled && (
                            <button onClick={handleClearAutoFill} className="text-xs text-red-500 hover:text-red-700 font-semibold">
                                Clear / Unlock
                            </button>
                        )}
                    </div>
                    <SearchableSelect
                        label=""
                        placeholder="Search company by name or ID..."
                        options={companies.map(c => ({
                            id: c.id,
                            label: c.name,
                            subLabel: c.memberId
                        }))}
                        onSelect={handleCompanySelect}
                    />
                    {formData.isAutoFilled && (
                        <p className="text-xs text-green-600 mt-2 flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-green-500"></span>
                            Details locked from company profile
                        </p>
                    )}
                </div>

                {}
                <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm mb-4 space-y-4">
                    <h3 className="font-bold text-gray-700 border-b pb-2">Invoice Details</h3>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold text-gray-500 mb-1">Invoice No</label>
                            <input
                                type="text"
                                value={formData.invoiceNumber}
                                onChange={handleInvoiceNumberChange}
                                className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-500 mb-1">Date</label>
                            <input type="date" value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none" />
                        </div>
                        <div className="col-span-2">
                            <label className="block text-xs font-bold text-gray-500 mb-1">Currency</label>
                            <select
                                value={formData.currency}
                                onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                                className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                            >
                                {currencies.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                    </div>
                </div>

                {}
                <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm mb-4 space-y-4">
                    <h3 className="font-bold text-gray-700 border-b pb-2">Customer Details</h3>
                    <div className="space-y-3">
                        <div>
                            <label className="block text-xs font-bold text-gray-500 mb-1">Full Name</label>
                            <input
                                name="name"
                                value={formData.customerDetails.name}
                                onChange={handleCustomerChange}
                                readOnly={formData.lockedFields.includes('name')}
                                className={`w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none ${formData.lockedFields.includes('name') ? 'bg-gray-50 text-gray-500 cursor-not-allowed' : ''}`}
                                placeholder="John Doe"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-500 mb-1">Email</label>
                            <input
                                name="email"
                                value={formData.customerDetails.email}
                                onChange={handleCustomerChange}
                                readOnly={formData.lockedFields.includes('email')}
                                className={`w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none ${formData.lockedFields.includes('email') ? 'bg-gray-50 text-gray-500 cursor-not-allowed' : ''}`}
                                placeholder="john@example.com"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-500 mb-1">Company Name</label>
                            <input
                                name="companyName"
                                value={formData.customerDetails.companyName}
                                onChange={handleCustomerChange}
                                readOnly={formData.lockedFields.includes('companyName')}
                                className={`w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none ${formData.lockedFields.includes('companyName') ? 'bg-gray-50 text-gray-500 cursor-not-allowed' : ''}`}
                                placeholder="Acme Inc"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 mb-1">Designation</label>
                                <input
                                    name="designation"
                                    value={formData.customerDetails.designation}
                                    onChange={handleCustomerChange}
                                    readOnly={formData.lockedFields.includes('designation')}
                                    className={`w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none ${formData.lockedFields.includes('designation') ? 'bg-gray-50 text-gray-500 cursor-not-allowed' : ''}`}
                                    placeholder="Director"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 mb-1">Member ID</label>
                                <input
                                    name="memberId"
                                    value={formData.customerDetails.memberId}
                                    onChange={handleCustomerChange}
                                    readOnly={formData.lockedFields.includes('memberId')}
                                    className={`w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none ${formData.lockedFields.includes('memberId') ? 'bg-gray-50 text-gray-500 cursor-not-allowed' : ''}`}
                                    placeholder="IGLA-123"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-500 mb-1">Address</label>
                            <textarea
                                name="address"
                                value={formData.customerDetails.address}
                                onChange={handleCustomerChange}
                                readOnly={formData.lockedFields.includes('address')}
                                className={`w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none h-24 resize-none ${formData.lockedFields.includes('address') ? 'bg-gray-50 text-gray-500 cursor-not-allowed' : ''}`}
                                placeholder="123 Street, City, Country"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-500 mb-1">Phone Number</label>
                                <input
                                    name="phoneNumber"
                                    value={(formData.customerDetails as any).phoneNumber || ''}
                                    onChange={handleCustomerChange}
                                    readOnly={formData.lockedFields.includes('phoneNumber')}
                                    className={`w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none ${formData.lockedFields.includes('phoneNumber') ? 'bg-gray-50 text-gray-500 cursor-not-allowed' : ''}`}
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-500 mb-1">Postal Code</label>
                                <input
                                    name="postalCode"
                                    value={(formData.customerDetails as any).postalCode || ''}
                                    onChange={handleCustomerChange}
                                    readOnly={formData.lockedFields.includes('postalCode')}
                                    className={`w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none ${formData.lockedFields.includes('postalCode') ? 'bg-gray-50 text-gray-500 cursor-not-allowed' : ''}`}
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-500 mb-1">Tax Number</label>
                            <input
                                name="taxNumber"
                                value={(formData.customerDetails as any).taxNumber || ''}
                                onChange={handleCustomerChange}
                                readOnly={formData.lockedFields.includes('taxNumber')}
                                className={`w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none ${formData.lockedFields.includes('taxNumber') ? 'bg-gray-50 text-gray-500 cursor-not-allowed' : ''}`}
                            />
                        </div>
                        {formData.currency === "INR" && (
                            <div>
                                <label className="block text-xs font-bold text-gray-500 mb-1">GST Number</label>
                                <input
                                    name="gstNumber"
                                    value={(formData.customerDetails as any).gstNumber || ''}
                                    onChange={handleCustomerChange}
                                    className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                    placeholder="GSTIN..."
                                />
                            </div>
                        )}
                    </div>
                </div>

                {/* Items */}
                <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm mb-4">
                    <div className="flex justify-between items-center border-b pb-2 mb-4">
                        <h3 className="font-bold text-gray-700">Items</h3>
                        <button onClick={addItem} className="text-xs bg-blue-50 text-blue-600 px-2 py-1 rounded-md font-bold flex items-center gap-1 hover:bg-blue-100">
                            <Plus className="w-3 h-3" /> Add Item
                        </button>
                    </div>

                    <div className="space-y-4">
                        {formData.items.map((item, index) => (
                            <div key={index} className="flex gap-2 items-start group">
                                <div className="flex-1 space-y-2">
                                    <div className="flex gap-2 items-center">
                                        <div className="flex-1">
                                            {/* @ts-ignore */}
                                            {/* @ts-ignore */}
                                            {item.isCustom ? (
                                                <div className="relative">
                                                    <input
                                                        placeholder="Item Name"
                                                        value={item.name}
                                                        onChange={(e) => handleItemChange(index, 'name', e.target.value)}
                                                        className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none pr-8"
                                                        autoFocus
                                                    />
                                                    <button
                                                        
                                                        onClick={() => handleItemChange(index, 'isCustom', false)}
                                                        className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-blue-500"
                                                        title="Search Product"
                                                    >
                                                        <Search className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            ) : (
                                                <SearchableSelect
                                                    label=""
                                                    placeholder="Select Product..."
                                                    options={products.map(p => ({
                                                        id: p.id,
                                                        label: p.name,
                                                        subLabel: `${p.type} - $${p.price}`
                                                    }))}
                                                    onSelect={(val) => {
                                                        const p = products.find(prod => prod.id === val);
                                                        if (p) {
                                                            const newItems = [...formData.items];
                                                            // @ts-ignore
                                                            newItems[index].name = p.name;
                                                            // @ts-ignore
                                                            newItems[index].price = p.sellingPrice ?? p.price;
                                                            // @ts-ignore
                                                            newItems[index].originalPrice = p.price;
                                                            // @ts-ignore
                                                            newItems[index].total = newItems[index].quantity * (p.sellingPrice ?? p.price);
                                                            // @ts-ignore
                                                            newItems[index].isCustom = true;
                                                            // @ts-ignore
                                                            newItems[index].productId = p.id;
                                                            // @ts-ignore
                                                            newItems[index].productType = p.type;

                                                            setFormData(prev => ({ ...prev, items: newItems }));
                                                        }
                                                    }}
                                                />
                                            )}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                        <div>
                                            <label className="text-[10px] text-gray-400 font-bold uppercase block truncate">Actual Price</label>
                                            <input
                                                type="number"
                                                
                                                value={item.originalPrice || 0}
                                                onChange={(e) => handleItemChange(index, 'originalPrice', parseFloat(e.target.value) || 0)}
                                                className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50 text-gray-500"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-[10px] text-gray-400 font-bold uppercase block truncate">Selling Price</label>
                                            <input
                                                type="number"
                                                value={item.price}
                                                onChange={(e) => handleItemChange(index, 'price', parseFloat(e.target.value) || 0)}
                                                className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none font-bold text-gray-800"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-[10px] text-gray-400 font-bold uppercase block truncate">Qty</label>
                                            <input
                                                type="number"
                                                value={item.quantity}
                                                onChange={(e) => handleItemChange(index, 'quantity', parseFloat(e.target.value) || 0)}
                                                className="w-full border rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-[10px] text-gray-400 font-bold uppercase block truncate">Total</label>
                                            <div className="w-full bg-gray-50 border rounded-lg p-2 text-sm font-bold text-gray-700 flex items-center h-[38px] overflow-hidden">
                                                {}
                                                {(item.quantity * item.price).toFixed(2)}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <button onClick={() => removeItem(index)} className="mt-8 p-2 text-gray-400 hover:text-red-500 transition-colors">
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        ))}
                    </div>

                    {formData.currency === 'INR' ? (
                        <div className="mt-4 pt-4 border-t space-y-2">
                            <div className="flex justify-between items-center text-sm text-gray-500">
                                <span>Total (Base)</span>
                                <span>{formData.currency} {calculateGrandTotal().toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between items-center text-sm text-gray-500">
                                <span>CGST (9%)</span>
                                <span>{formData.currency} {Math.round(calculateGrandTotal() * 0.09)}</span>
                            </div>
                            <div className="flex justify-between items-center text-sm text-gray-500">
                                <span>SGST (9%)</span>
                                <span>{formData.currency} {Math.round(calculateGrandTotal() * 0.09)}</span>
                            </div>
                            <div className="flex justify-between items-center pt-2 border-t mt-2">
                                <span className="font-bold text-gray-600">Grand Total</span>
                                <span className="font-bold text-xl text-blue-600">
                                    {formData.currency} {Math.round(calculateGrandTotal()) + Math.round(calculateGrandTotal() * 0.09) * 2}
                                </span>
                            </div>
                        </div>
                    ) : (
                        <div className="mt-4 pt-4 border-t flex justify-between items-center">
                            <span className="font-bold text-gray-600">Grand Total</span>
                            <span className="font-bold text-xl text-blue-600">
                                {formData.currency} {Math.round(calculateGrandTotal())}
                            </span>
                        </div>
                    )}
                </div>
            </div>

            {}
            <div ref={previewContainerRef} className="flex-1 min-w-0 bg-gray-200 rounded-xl overflow-y-auto p-4 xl:p-6 flex flex-col items-center">
                <div className="w-full mb-4 flex flex-wrap justify-end gap-2 xl:gap-3">
                    <button onClick={() => handleSave(true)} disabled={loading} className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 xl:px-6 py-2 rounded-full text-sm xl:text-base font-bold shadow-lg transition-transform hover:scale-105 active:scale-95 disabled:opacity-50 whitespace-nowrap">
                        <Save className="w-4 h-4" /> {loading ? 'Saving...' : 'Save Invoice'}
                    </button>
                    <button onClick={handleDownload} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 xl:px-6 py-2 rounded-full text-sm xl:text-base font-bold shadow-lg transition-transform hover:scale-105 active:scale-95 whitespace-nowrap">
                        <Download className="w-4 h-4" /> Download Invoice
                    </button>
                </div>

                <div
                    className="w-full flex justify-center overflow-x-hidden"
                    style={{
                        minHeight: `${Math.round(1123 * previewScale)}px`,
                    }}
                >
                    <div
                        id="invoice-preview-scaler"
                        ref={componentRef}
                        className="shadow-2xl print:shadow-none bg-white shrink-0"
                        style={{
                            width: '210mm',
                            transform: `scale(${previewScale})`,
                            transformOrigin: 'top center',
                        }}
                    >
                        <InvoiceTemplate
                            orderId={formData.invoiceNumber}
                            date={formData.date}
                            customerDetails={formData.customerDetails}
                            items={formData.items}
                            totalAmount={formData.currency === 'INR' ? Math.round(calculateGrandTotal()) + Math.round(calculateGrandTotal() * 0.09) * 2 : Math.round(calculateGrandTotal())}
                            currency={formData.currency}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
