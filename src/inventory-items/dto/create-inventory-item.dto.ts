export class CreateInventoryItemDto {
  itemName: string;
  stockKeepingUnit: string;
  category: string;
  quantityInStock?: number;
  reorderLevel?: number;
  unitCost: number;
  supplierId: number;
  warehouseId: number;
}
