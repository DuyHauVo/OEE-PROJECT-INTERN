"use client"

import { useState, useEffect } from "react"
import { 
  Shield, 
  Mail, 
  MapPin, 
  Image as ImageIcon, 
  Save,
  Loader2,
  X
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { useTenants, useTenant } from "@/hooks/use-tenants"
import { toast } from "sonner"

interface TenantDialogProps {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  tenantId?: string | null
  mode: "create" | "edit"
  initialData?: any
}

const CustomInput = ({ label, required = false, ...props }: any) => (
  <div className="space-y-1.5 group">
    <label className="text-[11px] font-bold text-gray-400 group-focus-within:text-indigo-600 transition-colors uppercase tracking-widest ml-1">
      {label} {required && <span className="text-rose-500">*</span>}
    </label>
    <Input 
      {...props} 
      className="h-11 bg-gray-50/50 border-gray-100 rounded-xl focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/5 transition-all duration-300 placeholder:text-gray-300 text-sm"
    />
  </div>
)

export function TenantDialog({ isOpen, onOpenChange, tenantId, mode, initialData }: TenantDialogProps) {
  const { createTenant, isCreating, updateTenant, isUpdating } = useTenants()
  const { data: fetchedData, isLoading: isFetching } = useTenant(tenantId || "")
  
  // Robustly select and unwrap data
  const rawTenant = fetchedData || initialData
  // ThingsBoard APIs often wrap the entity in a 'data' property
  const tenantData = rawTenant?.data || rawTenant
  const info = tenantData?.additionalInfo || {}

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
    if (isOpen && mode === "edit" && tenantData) {
      setFormData({
        name: tenantData.name || tenantData.title || info.name || info.title || "",
        code: tenantData.code || info.code || "",
        title: tenantData.title || tenantData.name || info.title || info.name || "",
        region: tenantData.region || info.region || "",
        country: tenantData.country || info.country || "",
        city: tenantData.city || info.city || "",
        address: tenantData.address || tenantData.address1 || info.address || info.address1 || "",
        description: tenantData.description || info.description || "",
        email: tenantData.email || info.email || "",
        imageUrl: tenantData.imageUrl || info.imageUrl || "",
        phone: tenantData.phone || info.phone || "",
        state: tenantData.state || info.state || "",
        zip: tenantData.zip || info.zip || ""
      })
    } else if (isOpen && mode === "create") {
      setFormData({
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
    }
  }, [mode, tenantData, isOpen])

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
      if (mode === "create") {
        await createTenant(formData)
      } else if (mode === "edit" && tenantId) {
        await updateTenant({ id: tenantId, data: formData })
      }
      onOpenChange(false)
    } catch (error) {
      // toast handled in hook
    }
  }

  const isPending = isCreating || isUpdating

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl p-0 overflow-hidden rounded-[32px] border-none shadow-2xl bg-white">
        <div className="flex flex-col h-[85vh] max-h-[800px]">
          {/* Header Area with Gradient */}
          <div className="relative p-8 pb-6 overflow-hidden shrink-0">
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-50/50 via-white to-violet-50/30 -z-10" />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 rounded-2xl bg-black flex items-center justify-center text-white shadow-lg shadow-black/10">
                  <Shield className="h-7 w-7" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black text-gray-900 tracking-tight">
                    {mode === "create" ? "Establish New Tenant" : "Refine Tenant Identity"}
                  </DialogTitle>
                  <DialogDescription className="text-gray-500 font-medium text-sm mt-0.5">
                    {mode === "create" ? "Configure a new workspace identity" : `Updating parameters for ${formData.name || 'tenant'}`}
                  </DialogDescription>
                </div>
              </div>
            </div>
          </div>

          {/* Form Content - Scrollable */}
          <div className="flex-1 overflow-y-auto px-8 pb-8 space-y-10 scrollbar-thin scrollbar-thumb-gray-100">
            {isFetching && mode === "edit" ? (
              <div className="h-64 flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
              </div>
            ) : (
              <>
                {/* Section: Basic */}
                <div className="space-y-6">
                  <div className="flex items-center gap-3 border-b border-gray-100 pb-3">
                    <div className="h-8 w-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
                      <Shield className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest">Base Identity</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-6">
                    <CustomInput label="Tenant Name" name="name" value={formData.name} onChange={handleChange} placeholder="e.g. Acme Corp" required />
                    <CustomInput label="Identification Code" name="code" value={formData.code} onChange={handleChange} placeholder="TEN-001" />
                    <div className="col-span-2">
                        <CustomInput label="Business Title" name="title" value={formData.title} onChange={handleChange} placeholder="High-performance manufacturing solutions" />
                    </div>
                  </div>
                </div>

                {/* Section: Contact */}
                <div className="space-y-6">
                  <div className="flex items-center gap-3 border-b border-gray-100 pb-3">
                    <div className="h-8 w-8 rounded-lg bg-rose-50 flex items-center justify-center text-rose-600">
                      <Mail className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest">Contact Gateway</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-6">
                    <CustomInput label="Enterprise Email" name="email" value={formData.email} onChange={handleChange} placeholder="admin@acme.com" />
                    <CustomInput label="Direct Phone" name="phone" value={formData.phone} onChange={handleChange} placeholder="+84 123 456 789" />
                  </div>
                </div>

                {/* Section: Location */}
                <div className="space-y-6">
                  <div className="flex items-center gap-3 border-b border-gray-100 pb-3">
                    <div className="h-8 w-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
                      <MapPin className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest">Physical Location</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-6">
                    <div className="col-span-2">
                      <CustomInput label="Street Address" name="address" value={formData.address} onChange={handleChange} placeholder="123 Industrial Way" />
                    </div>
                    <CustomInput label="City" name="city" value={formData.city} onChange={handleChange} placeholder="Hanoi" />
                    <CustomInput label="State / Province" name="state" value={formData.state} onChange={handleChange} placeholder="Vinh Tuy" />
                    <CustomInput label="Country" name="country" value={formData.country} onChange={handleChange} placeholder="Vietnam" />
                    <div className="grid grid-cols-2 gap-4">
                      <CustomInput label="Zip Code" name="zip" value={formData.zip} onChange={handleChange} placeholder="100000" />
                      <CustomInput label="Region" name="region" value={formData.region} onChange={handleChange} placeholder="Global" />
                    </div>
                  </div>
                </div>

                {/* Section: Brand */}
                <div className="space-y-6">
                  <div className="flex items-center gap-3 border-b border-gray-100 pb-3">
                    <div className="h-8 w-8 rounded-lg bg-violet-50 flex items-center justify-center text-violet-600">
                      <ImageIcon className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest">Brand Essence</h3>
                  </div>
                  <div className="space-y-6">
                    <CustomInput label="Logo Asset URL" name="imageUrl" value={formData.imageUrl} onChange={handleChange} placeholder="https://cdn.example.com/logo.svg" />
                    <div className="space-y-1.5 group">
                      <label className="text-[11px] font-bold text-gray-400 group-focus-within:text-indigo-600 uppercase tracking-widest ml-1">Narrative Description</label>
                      <Textarea 
                        name="description"
                        value={formData.description}
                        onChange={handleChange}
                        className="bg-gray-50/50 border-gray-100 rounded-xl focus:bg-white focus:border-indigo-400 transition-all min-h-[100px] resize-none text-sm placeholder:text-gray-300" 
                        placeholder="Define the scope and nature of this tenant..."
                      />
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Footer Bar */}
          <div className="p-6 bg-gray-50/50 border-t border-gray-100 flex items-center justify-between shrink-0">
             <Button 
                variant="ghost" 
                onClick={() => onOpenChange(false)}
                className="h-12 px-8 rounded-2xl text-gray-500 font-bold hover:bg-gray-200/50 transition-colors"
             >
                Discard
             </Button>
             <Button 
                onClick={handleSave}
                disabled={isPending}
                className="h-12 px-10 bg-black hover:bg-gray-800 text-white rounded-2xl font-bold shadow-xl shadow-black/10 transition-all flex items-center gap-2 active:scale-95"
             >
                {isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
                {mode === "create" ? "Establish Tenant" : "Communicate Changes"}
             </Button>
          </div>
        </div>
      </DialogContent>

      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@100..900&display=swap');
        
        .premium-font {
          font-family: 'Outfit', sans-serif !important;
        }

        h2, h3, button, label, input, textarea {
          font-family: 'Outfit', sans-serif !important;
        }
      `}</style>
    </Dialog>
  )
}
