export type ReviewStatus = "NEEDS_REVIEW" | "MANUALLY_CORRECTED" | "CONFIRMED";
export type Scalar = string | number | boolean | null;

export interface ProductImage {
  image_id: string;
  filename: string;
  url: string;
  source_label?: string | null;
  page_number?: number | null;
  description?: string | null;
}

export interface Trim {
  name: string;
  code?: Scalar;
  specification?: Scalar;
  size?: Scalar;
  quantity?: Scalar;
}
export interface DesignAsset {
  asset_id: string;
  asset_type: string;
  name: string;
  description?: string | null;
  url: string;
  source_label?: string | null;
  placement?: string | null;
  dimensions?: string | null;
  colours?: string[];
  artwork_code?: string | null;
}
export interface Group { pack: Pack; products: Product[] }
export interface Product {
  product_id: string;
  document_id: string;
  product_name: string;
  product_subtype?: string | null;
  design_assets?: DesignAsset[];
  design_details?: Record<string, string[]>;
  category: string;
  component_label?: string | null;
  quantity_in_pack?: Scalar;
  fabric: {
    composition?: Scalar;
    construction?: Scalar;
    gsm?: Scalar;
    classification: string[];
    solid_shade_assessment: string[];
    aop: {
      number_of_print_colours?: Scalar;
      repeat_size?: Scalar;
      print_coverage_percent?: Scalar;
      ground_colour?: Scalar;
      printing_technique?: Scalar;
    };
    yarn_dyed: {
      number_of_yarn_colours?: Scalar;
      yarn_colours: string[];
      stripe_width?: Scalar;
      stripe_repeat_size?: Scalar;
    };
    special_finishes: string[];
  };
  construction: {
    neck_construction?: Scalar;
    opening_construction?: Scalar;
    additional_features: string[];
    details: string[];
  };
  embellishments: {
    types: string[];
    placement_print: {
      technique?: Scalar;
      width?: Scalar;
      height?: Scalar;
      width_height?: Scalar;
      number_of_colours?: Scalar;
      position?: Scalar;
      coverage_area?: Scalar;
    };
    embroidery: {
      type?: Scalar;
      stitch_count?: Scalar;
      size?: Scalar;
      number_of_colours?: Scalar;
    };
  };
  trims: Trim[];
  source_pages: (number | string)[];
  missing_fields: string[];
  review_status: ReviewStatus;
  source_files?: string[];
  pack_id?: string;
  product_images: ProductImage[];
  confidence?: number | null;
  confirmed_by?: string;
  confirmed_at?: string;
}

export interface Pack {
  pack_id: string;
  document_id: string;
  filenames: string[];
  style_number?: string | null;
  customer?: string | null;
  season?: string | null;
  phase?: string | null;
  description?: string | null;
  pack_type?: string | null;
  pack_quantity?: number | null;
  product_count: number;
  sold_as_set?: boolean | null;
  components: string[];
  analysis_summary: string;
  product_ids: string[];
  missing_fields: string[];
  review_status: ReviewStatus;
  confidence?: number | null;
  confirmed_by?: string;
  confirmed_at?: string;
}

export interface Analysis {
  analysis_group: number;
  source_files: string[];
  pack_configuration: Pack;
  product_identifications: Product[];
}

export interface AnalyzeResponse {
  document: { document_id: string; filenames: string[]; page_count: number; file_count: number; pack_count?: number; pack_ids?: string[] };
  analyses?: Analysis[];
  pack_configuration?: Pack; // single-file responses
  pack_configurations?: Pack[];
  product_identifications: Product[];
  analysis_summary: string;
}