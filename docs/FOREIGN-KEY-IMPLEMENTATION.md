# Foreign Key Implementation: Product Code Synchronization

## Overview
This document describes the implementation of proper foreign key constraint between Production Assignments and Products to ensure data integrity.

## Problem Statement
Previously, the Production Assignment page allowed users to manually enter product codes, leading to:
- Inconsistent product codes
- Non-existent product references  
- Data integrity issues
- Synchronization problems between tables

## Solution Implemented

### 1. Database Schema Relationship
```
Products Table (Master Data)
├─ id (Primary Key)
├─ code (Unique: SP001, SP002, etc.) ← Foreign Key Reference
├─ name
├─ unit
├─ description
└─ status

ProductionAssignments Table
├─ id (Primary Key)
├─ productId (Foreign Key → Products.id)
├─ productCode (Foreign Key → Products.code) ← Enforced in UI
└─ ... other fields
```

### 2. UI Implementation Changes

#### Before (Problematic)
- Text input field allowing manual entry
- No validation of product existence
- Risk of typos and invalid references

#### After (Fixed)
- Dropdown Select component populated from Products table
- Users can ONLY select existing products
- Automatic productCode assignment from selected product
- Product name displayed for reference
- Required field validation (marked with *)

### 3. Code Changes

**File: `app/production/assignment/page.tsx`**

#### Key Changes:
1. **Removed manual entry capability**
   - Replaced `<Input>` with `<Select>` component
   - Users select from dropdown list

2. **Added Foreign Key Validation**
   ```typescript
   const handleSubmitAssignment = () => {
     // Validate: productId must be a valid product code
     const selectedProduct = products.find(p => p.code === formData.productId)
     if (!selectedProduct) {
       alert("Vui lòng chọn sản phẩm hợp lệ từ danh sách")
       return
     }
     // ... rest of submission
   }
   ```

3. **Dropdown Implementation**
   ```typescript
   <Select
     value={formData.productId}
     onValueChange={(productCode) => {
       setFormData({ ...formData, productId: productCode })
     }}
   >
     <SelectTrigger className="mt-1.5">
       <SelectValue placeholder="Chọn sản phẩm từ danh sách" />
     </SelectTrigger>
     <SelectContent>
       {products.map((product) => (
         <SelectItem key={product.id} value={product.code}>
           <div className="flex items-center gap-2">
             <span className="font-mono font-semibold text-primary">
               {product.code}
             </span>
             <span className="text-muted-foreground">-</span>
             <span>{product.name}</span>
           </div>
         </SelectItem>
       ))}
     </SelectContent>
   </Select>
   ```

4. **Display Selected Product Name**
   ```typescript
   {formData.productId && (
     <div className="text-xs text-muted-foreground mt-1">
       Đã chọn: {products.find(p => p.code === formData.productId)?.name}
     </div>
   )}
   ```

### 4. Data Flow

1. **Selection**: User selects from dropdown (e.g., "SP001 - Bánh răng côn M4")
2. **Storage**: `formData.productId` stores the product code ("SP001")
3. **Validation**: Before submit, verify product exists in database
4. **Assignment Creation**: 
   ```typescript
   productId: selectedProduct.id,        // Database ID
   productCode: selectedProduct.code,    // Code (SP001) - Foreign Key
   ```

### 5. Constraints Enforced

✅ **No manual entry** - Dropdown only  
✅ **100% match guarantee** - Data matches Products table exactly  
✅ **Required field** - Cannot submit without selection  
✅ **Validation** - Error alert if invalid product detected  
✅ **Foreign key integrity** - ProductCode always references valid product  
✅ **Lookup display** - Product name shown for clarity  

### 6. Data Synchronization

When products are added, modified, or deleted:
- Dropdown automatically reflects changes (data from `products` array)
- Existing assignments remain valid (reference by ID and code)
- No manual sync needed

### 7. Dropdown Display Format

**Format**: `[CODE] - [PRODUCT NAME]`

**Examples**:
- SP001 - Bánh răng côn M4
- SP002 - Trục truyền động
- SP003 - Vỏ hộp số
- SP004 - Khớp nối mềm
- SP005 - Bạc lót đồng
- SP006 - Cam phân phối

### 8. Validation Rules

```
Before Submit:
✓ Equipment selected
✓ Product selected (NOT empty)
✓ Target quantity > 0
✓ Start date set
✓ End date set
✓ Process name provided

✗ Manual product entry
✗ Empty product field
✗ Non-existent product code
```

### 9. Error Handling

If validation fails, user sees:
```
"Vui lòng chọn sản phẩm hợp lệ từ danh sách"
(Please select a valid product from the list)
```

### 10. Migration Path (if updating existing data)

For existing records with invalid productCodes:
1. Create data migration script
2. Cross-reference productCode with Products table
3. Update invalid codes to valid ones or flag for review
4. Set productId from Products table

---

## Testing Checklist

- [ ] Dropdown displays all active products
- [ ] Selecting product updates form correctly
- [ ] Product name displays below dropdown
- [ ] Cannot submit without product selection
- [ ] Cannot manually type invalid product code
- [ ] Existing assignments still display correctly
- [ ] New assignments use valid product codes
- [ ] Export/CSV includes correct product codes
- [ ] Weekly plan shows correct product assignments

---

## Related Files

- **Master Data**: `app/master-data/products/page.tsx`
- **Assignment Page**: `app/production/assignment/page.tsx`
- **Types**: `lib/types.ts`
- **Mock Data**: `lib/mock-data.ts`
- **Weekly Plan**: `app/production/weekly-plan/page.tsx`
