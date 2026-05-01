export type TeaType = {
  id: string;
  name: string;
  slug: string;
};

export type RatingDimension = {
  id: string;
  tea_type_id: string;
  name: string;
  slug: string;
  display_order: number;
  active: boolean;
};

export type Shop = {
  id: string;
  name: string;
  address: string | null;
  google_place_id: string | null;
  lat: number | null;
  lng: number | null;
};

export type Tea = {
  id: string;
  tea_type_id: string;
  shop_id: string | null;
  name: string;
  notes: string | null;
};

export type RatingPhoto = {
  id: string;
  rating_id: string;
  storage_path: string;
  created_at: string;
};
