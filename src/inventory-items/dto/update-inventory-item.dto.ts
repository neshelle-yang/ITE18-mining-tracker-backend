export class UpdateInventoryItemDto {
  itemName?: string;
  stockKeepingUnit?: string;
  category?: string;
  quantityInStock?: number;
  reorderLevel?: number;
  unitCost?: number;
  supplierId?: number;
  warehouseId?: number;
}
