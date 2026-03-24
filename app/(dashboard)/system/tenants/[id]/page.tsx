"use client"

import { useState, useEffect, use } from "react"
import { useRouter } from "next/navigation"
import { 
  ChevronLeft, 
  Shield, 
  User, 
  MapPin, 
  Mail, 
  Phone, 
  Globe, 
  Image as ImageIcon, 
  FileText,
  Save,
  Loader2
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { AppLayout } from "@/components/layout/app-layout"
import { cn } from "@/lib/utils"
import { useTenants, useTenant } from "@/hooks/use-tenants"
import { toast } from "sonner"

// Section Component with CSS animation
const FormSection = ({ title, icon: Icon, children, className }: any) => (
  <div 
    className={cn(
      "bg-white/80 backdrop-blur-xl rounded-3xl p-8 border border-white shadow-[0_8px_32px_rgba(0,0,0,0.04)] hover:shadow-[0_8px_32px_rgba(99,102,241,0.08)] transition-all duration-500 animate-in fade-in slide-in-from-bottom-4 duration-1000",
      className
    )}
  >
    <div className="flex items-center gap-4 mb-8">
      <div className="h-12 w-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600">
        <Icon className="h-6 w-6" />
      </div>
      <h2 className="text-xl font-bold text-gray-900 tracking-tight">{title}</h2>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
      {children}
    </div>
  </div>
)

const CustomInput = ({ label, required = false, ...props }: any) => (
  <div className="space-y-2 group">
    <label className="text-[13px] font-semibold text-gray-500 group-focus-within:text-indigo-600 transition-colors uppercase tracking-wider ml-1">
      {label} {required && <span className="text-rose-500">*</span>}
    </label>
    <Input 
      {...props} 
      className="h-12 bg-gray-50/50 border-gray-100 rounded-2xl focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 transition-all duration-300 placeholder:text-gray-300"
    />
  </div>
)

export default function EditTenantPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter()
  const { id } = use(params)
  const { updateTenant, isUpdating } = useTenants()
  const { data: tenant, isLoading: isFetching } = useTenant(id)
  
  const [formData, setFormData] = useState({
    name: "",
    code: "",
    title: "",
    region: "",
    country: "",
    city: "",
    address: "",
    description: "",
    email: "",
    imageUrl: "",
    phone: "",
    state: "",
    zip: ""
  })

  useEffect(() => {
    if (tenant) {
      setFormData({
        name: tenant.name || "",
        code: tenant.code || "",
        title: tenant.title || "",
        region: tenant.region || "",
        country: tenant.country || "",
        city: tenant.city || "",
        address: tenant.address || "",
        description: tenant.description || "",
        email: tenant.email || "",
        imageUrl: tenant.imageUrl || "",
        phone: tenant.phone || "",
        state: tenant.state || "",
        zip: tenant.zip || ""
      })
    }
  }, [tenant])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleSave = async () => {
    if (!formData.name) {
      toast.error("Vui lòng nhập tên Tenant")
      return
    }
    
    try {
      await updateTenant({ id, data: formData })
      router.push("/system/tenant-list")
    } catch (error) {
      // toast is handled in the hook
    }
  }

  const handleCancel = () => router.back()

  if (isFetching) {
    return (
      <AppLayout>
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="min-h-screen pb-20 pt-4 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        {/* Animated Background Elements */}
        <div className="fixed inset-0 pointer-events-none -z-10">
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-200/20 blur-[120px] rounded-full animate-pulse" />
          <div className="absolute bottom-[10%] right-[-5%] w-[35%] h-[35%] bg-violet-200/20 blur-[120px] rounded-full animate-pulse delay-1000" />
        </div>

        {/* Header */}
        <div className="max-w-5xl mx-auto flex items-center justify-between mb-12 animate-in fade-in slide-in-from-left-4 duration-700">
          <div className="flex items-center gap-6">
            <button 
              onClick={handleCancel}
              className="h-12 w-12 rounded-2xl bg-white border border-gray-100 flex items-center justify-center text-gray-600 hover:text-indigo-600 hover:border-indigo-200 hover:shadow-lg transition-all active:scale-95"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-3xl font-black text-gray-900 leading-tight">Edit Tenant</h1>
              <p className="text-gray-500 font-medium">Review and update workspace parameters</p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-3">
            <Button 
                variant="ghost" 
                onClick={handleCancel}
                disabled={isUpdating}
                className="h-12 px-6 rounded-2xl text-gray-500 font-bold hover:bg-gray-100"
            >
                Cancel
            </Button>
            <Button 
                onClick={handleSave}
                disabled={isUpdating}
                className="h-12 px-8 bg-black hover:bg-gray-800 text-white rounded-2xl font-bold shadow-xl shadow-black/10 flex items-center gap-2 group transition-all"
            >
                {isUpdating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4 group-hover:scale-110 transition-transform" />}
                Save Changes
            </Button>
          </div>
        </div>

        <div className="max-w-5xl mx-auto space-y-8">
          {/* Section 1: Basic Identity */}
          <FormSection title="Basic Identity" icon={Shield}>
            <CustomInput label="Tenant Name" name="name" value={formData.name} onChange={handleChange} placeholder="e.g. Acme Corporation" required />
            <CustomInput label="Identification Code" name="code" value={formData.code} onChange={handleChange} placeholder="TEN-XXXX" />
            <div className="md:col-span-2 space-y-2 mt-4">
               <label className="text-[13px] font-semibold text-gray-500 uppercase tracking-wider ml-1">Business Title</label>
               <Input 
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="Core Digital Solutions Provider"
                className="h-16 text-lg font-bold bg-white border-2 border-gray-100 rounded-2xl focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 placeholder:text-gray-200"
               />
            </div>
          </FormSection>

          {/* Section 2: Contact Gateway */}
          <FormSection title="Contact Gateway" icon={Mail}>
            <div className="relative group">
              <label className="text-[13px] font-semibold text-gray-500 group-focus-within:text-indigo-600 uppercase tracking-wider ml-1 mb-2 block">Enterprise Email</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
                <Input name="email" value={formData.email} onChange={handleChange} placeholder="tenant@example.com" className="pl-12 h-12 bg-gray-50/50 rounded-2xl border-gray-100" />
              </div>
            </div>
            <div className="relative group">
              <label className="text-[13px] font-semibold text-gray-500 group-focus-within:text-indigo-600 uppercase tracking-wider ml-1 mb-2 block">Direct Phone</label>
              <div className="relative">
                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
                <Input name="phone" value={formData.phone} onChange={handleChange} placeholder="+84 123 456 789" className="pl-12 h-12 bg-gray-50/50 rounded-2xl border-gray-100" />
              </div>
            </div>
          </FormSection>

          {/* Section 3: Physical Presence */}
          <FormSection title="Physical Presence" icon={MapPin}>
            <div className="md:col-span-2">
              <CustomInput label="Street Address" name="address" value={formData.address} onChange={handleChange} placeholder="123 Innovative Way" />
            </div>
            <CustomInput label="City" name="city" value={formData.city} onChange={handleChange} placeholder="San Francisco" />
            <CustomInput label="State / Province" name="state" value={formData.state} onChange={handleChange} placeholder="California" />
            <CustomInput label="Country" name="country" value={formData.country} onChange={handleChange} placeholder="United States" />
            <div className="grid grid-cols-2 gap-4">
              <CustomInput label="Zip Code" name="zip" value={formData.zip} onChange={handleChange} placeholder="94103" />
              <CustomInput label="Region" name="region" value={formData.region} onChange={handleChange} placeholder="Global" />
            </div>
          </FormSection>

          {/* Section 4: Brand & Essence */}
          <FormSection title="Brand & Essence" icon={ImageIcon}>
            <div className="md:col-span-2">
              <div className="space-y-4">
                <label className="text-[13px] font-semibold text-gray-500 uppercase tracking-wider ml-1">Logo Manifest</label>
                <div className="flex gap-6 items-center">
                  <div className="h-24 w-24 rounded-3xl bg-gray-50 border-2 border-dashed border-gray-200 flex flex-col items-center justify-center text-gray-400 transition-all hover:border-indigo-400 hover:bg-white hover:text-indigo-500 cursor-pointer">
                    <ImageIcon className="h-8 w-8 mb-1" />
                    <span className="text-[10px] font-black uppercase">Upload</span>
                  </div>
                  <div className="flex-1">
                    <Input name="imageUrl" value={formData.imageUrl} onChange={handleChange} placeholder="https://example.com/logo.png" className="h-12 bg-gray-50/50 rounded-2xl border-gray-100" />
                    <p className="text-[11px] text-gray-400 mt-2 italic">Format: .png, .svg up to 2MB</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="md:col-span-2 space-y-2">
              <label className="text-[13px] font-semibold text-gray-500 uppercase tracking-wider ml-1">Narrative Description</label>
              <Textarea 
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Optional description of the tenant's purpose and scope..." 
                className="min-h-[120px] rounded-3xl bg-gray-50/50 border-gray-100 focus:bg-white transition-all resize-none shadow-inner"
              />
            </div>
          </FormSection>

          {/* Submit for Mobile */}
          <div 
            className="sm:hidden grid grid-cols-2 gap-4 mt-12 animate-in fade-in slide-in-from-bottom-6 duration-1000"
          >
            <Button variant="outline" onClick={handleCancel} disabled={isUpdating} className="h-14 rounded-2xl font-bold">Cancel</Button>
            <Button onClick={handleSave} disabled={isUpdating} className="h-14 bg-black text-white rounded-2xl font-bold">
              {isUpdating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Update
            </Button>
          </div>
        </div>
      </div>

      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@100..900&display=swap');
        
        :root {
          --font-premium: 'Outfit', sans-serif;
        }

        body {
          background-color: #fafafa;
        }

        h1, h2, h3, button, label {
          font-family: var(--font-premium) !important;
        }

        .animate-pulse {
          animation: pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }

        @keyframes pulse {
          0%, 100% { opacity: 0.1; transform: scale(1); }
          50% { opacity: 0.3; transform: scale(1.1); }
        }
      `}</style>
    </AppLayout>
  )
}
