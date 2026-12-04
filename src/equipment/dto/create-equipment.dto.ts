export class CreateEquipmentDto {
  brandId: number;
  serialNumber: string;
  category: string;
  statusId: number;
  purchaseDate?: string | null;
  locationId: number;
}
