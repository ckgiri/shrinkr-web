export type ToolMode = "shrink" | "strip" | "view";
export type FormatChoice = "keep" | "webp" | "jpeg" | "png";
export type ResizeChoice = "none" | "max" | "exact";
export type FitChoice = "cover" | "contain" | "fill";

/** Starting options for the image tool. Plain data so it can be passed to the client component. */
export interface Preset {
  mode: ToolMode;
  format: FormatChoice;
  resize: ResizeChoice;
  maxWidth: number;
  maxHeight: number;
  width: number;
  height: number;
  fit: FitChoice;
  /** 1 to 100. */
  quality: number;
  /** Target size in KB; 0 for none. */
  maxKB: number;
  removeMetadata: boolean;
  /** Value for the file input's accept attribute. */
  accept: string;
  /** Text on the start button, such as "Compress" or "Convert". */
  action: string;
  /** Shows the HEIC support note above the tool. */
  heic?: boolean;
}

export interface Faq {
  q: string;
  a: string;
}

export interface Tool {
  slug: string;
  /** Short name for navigation and links. */
  name: string;
  /** Page <title> (the layout adds nothing; titles are written in full). */
  title: string;
  description: string;
  h1: string;
  intro: string;
  steps: [string, string, string];
  preset: Preset;
  faq: Faq[];
}

const ACCEPT_ALL = "image/jpeg,image/png,image/webp,image/avif,image/gif,image/bmp,image/heic,image/heif,.heic,.heif,.jpg,.jpeg,.png,.webp";

const BASE: Preset = {
  mode: "shrink",
  format: "webp",
  resize: "max",
  maxWidth: 2048,
  maxHeight: 2048,
  width: 1200,
  height: 1200,
  fit: "cover",
  quality: 80,
  maxKB: 0,
  removeMetadata: true,
  accept: ACCEPT_ALL,
  action: "Compress",
};

const PRIVACY_FAQ: Faq = {
  q: "Are my images uploaded?",
  a: "No. Images are processed in your browser with JavaScript and the browser's own image decoder. They are never uploaded to a server, and the tool keeps working offline once the page has loaded.",
};

const EXIF_FAQ: Faq = {
  q: "What is EXIF metadata?",
  a: "Cameras and phones save extra information inside each photo: the GPS location where it was taken, the date and time, the camera or phone model, its serial number and the software used. Anyone who gets the file can read it. With \"Remove metadata\" on, all of it is removed.",
};

const FORMATS_FAQ: Faq = {
  q: "Which formats are supported?",
  a: "JPEG, PNG and WebP work in every modern browser. AVIF, GIF and BMP can be read where the browser supports them (the first frame of a GIF is used). HEIC photos from iPhones can be opened in Safari; other browsers can't decode HEIC yet.",
};

const LIMIT_FAQ: Faq = {
  q: "Is there a limit on file size or number of images?",
  a: "There is no fixed limit. Everything runs on your device, so very large images (over about 50 megapixels) or hundreds of files at once depend on your device's memory. Images are processed two at a time.",
};

export const HOME: Tool = {
  slug: "",
  name: "Image compressor",
  title: "Shrinkr – Free online image compressor, resizer and converter",
  description:
    "Compress, resize and convert JPEG, PNG and WebP images, and remove EXIF metadata such as GPS location. Free, no sign-up. Images are processed in your browser and never uploaded.",
  h1: "Compress, resize and convert images",
  intro:
    "Make photos smaller for email, websites and uploads. Resize, convert to WebP, JPEG or PNG, and remove EXIF metadata such as the GPS location. Images are processed in your browser and never uploaded.",
  steps: [
    "Add images: drop them on the box, choose them, or paste from the clipboard.",
    "Pick the size, format and quality. The defaults suit most photos.",
    "Download each image, or all of them as a ZIP file.",
  ],
  preset: BASE,
  faq: [
    PRIVACY_FAQ,
    {
      q: "How much smaller will my images get?",
      a: "Phone photos usually shrink by 70–90% when resized to 2048 pixels and saved as WebP, with no visible difference on screen. Screenshots and graphics saved as PNG often shrink by half when converted to WebP.",
    },
    {
      q: "What do the quality and target size settings do?",
      a: "Quality sets how much detail is kept for JPEG and WebP (80 is a good default). Target size sets a maximum file size in KB: the quality is lowered, and then the image is made smaller, until the file fits.",
    },
    EXIF_FAQ,
    FORMATS_FAQ,
    LIMIT_FAQ,
  ],
};

export const TOOLS: Tool[] = [
  {
    slug: "compress-image",
    name: "Compress",
    title: "Compress images online – JPEG, PNG and WebP | Shrinkr",
    description:
      "Reduce the file size of JPEG, PNG and WebP images in your browser. Set the quality or a target size in KB. Free, no uploads, no sign-up.",
    h1: "Compress images",
    intro:
      "Reduce the file size of JPEG, PNG and WebP images while keeping their format and dimensions. Set a quality, or a target size in KB for forms with an upload limit. Images are processed in your browser and never uploaded.",
    steps: [
      "Add one or more images.",
      "Choose a quality, or enter a target size in KB.",
      "Download the smaller images, one by one or as a ZIP file.",
    ],
    preset: { ...BASE, format: "keep", resize: "none", quality: 75 },
    faq: [
      PRIVACY_FAQ,
      {
        q: "Will compression reduce image quality?",
        a: "JPEG and WebP compression removes detail that is hard to see. At quality 75–85 most photos look the same on screen. If a re-encoded file would be bigger than the original, the original is kept with only its metadata removed.",
      },
      {
        q: "How do I compress an image to under 100 KB or 1 MB?",
        a: "Enter the size in the \"Target size\" box (for example 100 or 1000 KB). The quality is lowered step by step, and if that isn't enough the image is made smaller until the file fits.",
      },
      {
        q: "Can PNG files be compressed?",
        a: "PNG is lossless, so re-saving it changes little. For photos and screenshots, converting to WebP or JPEG usually saves far more. Choose WebP in the format box.",
      },
      LIMIT_FAQ,
    ],
  },
  {
    slug: "resize-image",
    name: "Resize",
    title: "Resize images online – change width and height | Shrinkr",
    description:
      "Resize JPEG, PNG and WebP images to a maximum width and height or an exact size, with crop (cover) or pad (contain). Free, in your browser, no uploads.",
    h1: "Resize images",
    intro:
      "Change the width and height of many images at once. Fit them within a maximum size to keep the shape, or set an exact size and crop or pad to fill it. Images are processed in your browser and never uploaded.",
    steps: [
      "Add one or more images.",
      "Choose \"Fit within\" for a maximum size, or \"Exact size\" with crop or pad.",
      "Download the resized images, one by one or as a ZIP file.",
    ],
    preset: { ...BASE, format: "keep", resize: "max", maxWidth: 1280, maxHeight: 1280, quality: 85, action: "Resize" },
    faq: [
      PRIVACY_FAQ,
      {
        q: "What is the difference between cover, contain and fill?",
        a: "Cover fills the exact size and crops what doesn't fit (good for avatars and thumbnails). Contain fits the whole image inside and pads the rest with white or transparency. Fill stretches the image to the exact size, which can distort it.",
      },
      {
        q: "Will small images be enlarged?",
        a: "No. Images smaller than the size you choose keep their size, because enlarging only makes them blurry.",
      },
      {
        q: "Does resizing keep the image orientation?",
        a: "Yes. Photos are rotated upright using their EXIF orientation before resizing, so they look the same as in your photo viewer.",
      },
      LIMIT_FAQ,
    ],
  },
  {
    slug: "convert-to-webp",
    name: "To WebP",
    title: "Convert images to WebP online – JPG and PNG to WebP | Shrinkr",
    description: "Convert JPG and PNG images to WebP in your browser. Smaller files with the same look. Free, no uploads, no sign-up.",
    h1: "Convert images to WebP",
    intro:
      "Convert JPEG and PNG images to WebP, a format supported by all modern browsers that is usually 25–35% smaller than JPEG at the same quality. Transparency is kept. Images are processed in your browser and never uploaded.",
    steps: ["Add JPEG or PNG images.", "Adjust the quality if you like (80 is a good default).", "Download the WebP images, one by one or as a ZIP file."],
    preset: { ...BASE, format: "webp", resize: "none", quality: 80, action: "Convert" },
    faq: [
      PRIVACY_FAQ,
      {
        q: "Why use WebP?",
        a: "WebP files are smaller than JPEG and PNG for the same visual quality, so pages load faster. Chrome, Edge, Firefox and Safari all support WebP.",
      },
      {
        q: "Is transparency kept when converting PNG to WebP?",
        a: "Yes. WebP supports transparency, so transparent areas of a PNG stay transparent.",
      },
      FORMATS_FAQ,
    ],
  },
  {
    slug: "png-to-jpg",
    name: "PNG to JPG",
    title: "Convert PNG to JPG online | Shrinkr",
    description: "Convert PNG images to JPG in your browser. Transparent areas become white. Free, no uploads, no sign-up.",
    h1: "Convert PNG to JPG",
    intro:
      "Convert PNG images to JPG for smaller files and wider compatibility. JPG doesn't support transparency, so transparent areas become white. Images are processed in your browser and never uploaded.",
    steps: ["Add PNG images.", "Adjust the quality if you like.", "Download the JPG images, one by one or as a ZIP file."],
    preset: { ...BASE, format: "jpeg", resize: "none", quality: 90, accept: "image/png,.png," + ACCEPT_ALL, action: "Convert" },
    faq: [
      PRIVACY_FAQ,
      {
        q: "What happens to transparent areas?",
        a: "JPG has no transparency, so transparent pixels are filled with white. To keep transparency, convert to WebP instead.",
      },
      {
        q: "Why is the JPG smaller than the PNG?",
        a: "PNG stores every pixel exactly, while JPG uses lossy compression designed for photos. For photos and screenshots the JPG is usually much smaller.",
      },
      FORMATS_FAQ,
    ],
  },
  {
    slug: "jpg-to-png",
    name: "JPG to PNG",
    title: "Convert JPG to PNG online | Shrinkr",
    description: "Convert JPG images to PNG in your browser. Free, no uploads, no sign-up.",
    h1: "Convert JPG to PNG",
    intro:
      "Convert JPG images to PNG, a lossless format, for editing or for sites that require PNG. The PNG is usually larger than the JPG. Images are processed in your browser and never uploaded.",
    steps: ["Add JPG images.", "Optionally resize them.", "Download the PNG images, one by one or as a ZIP file."],
    preset: { ...BASE, format: "png", resize: "none", quality: 90, accept: "image/jpeg,.jpg,.jpeg," + ACCEPT_ALL, action: "Convert" },
    faq: [
      PRIVACY_FAQ,
      {
        q: "Why is the PNG bigger than the JPG?",
        a: "PNG is lossless: it stores every pixel exactly. Converting a JPG to PNG doesn't add detail, but the file gets bigger. Use PNG when a site or app requires it, or for further editing.",
      },
      {
        q: "Does converting to PNG improve quality?",
        a: "No. The image looks the same as the JPG; any compression artefacts in the JPG remain.",
      },
      FORMATS_FAQ,
    ],
  },
  {
    slug: "webp-to-jpg",
    name: "WebP to JPG",
    title: "Convert WebP to JPG online | Shrinkr",
    description: "Convert WebP images to JPG in your browser, for apps and sites that don't accept WebP. Free, no uploads, no sign-up.",
    h1: "Convert WebP to JPG",
    intro:
      "Convert WebP images to JPG for apps, sites and editors that don't accept WebP. Transparent areas become white. Images are processed in your browser and never uploaded.",
    steps: ["Add WebP images.", "Adjust the quality if you like.", "Download the JPG images, one by one or as a ZIP file."],
    preset: { ...BASE, format: "jpeg", resize: "none", quality: 90, accept: "image/webp,.webp," + ACCEPT_ALL, action: "Convert" },
    faq: [
      PRIVACY_FAQ,
      {
        q: "Why convert WebP to JPG?",
        a: "Some older apps, print services and upload forms only accept JPG or PNG. JPG opens everywhere.",
      },
      {
        q: "Are animated WebP files supported?",
        a: "Only the first frame is converted, because JPG has no animation.",
      },
      FORMATS_FAQ,
    ],
  },
  {
    slug: "heic-to-jpg",
    name: "HEIC to JPG",
    title: "Convert HEIC to JPG online – iPhone photos | Shrinkr",
    description:
      "Convert iPhone HEIC photos to JPG in your browser, where the browser supports HEIC (Safari). Free, no uploads, no sign-up.",
    h1: "Convert HEIC to JPG",
    intro:
      "Convert HEIC photos from an iPhone or iPad to JPG. This works in browsers that can open HEIC images, which today means Safari on Mac, iPhone and iPad. Images are processed in your browser and never uploaded.",
    steps: ["Open this page in Safari and add HEIC photos.", "Adjust the size and quality if you like.", "Download the JPG photos, one by one or as a ZIP file."],
    preset: {
      ...BASE,
      format: "jpeg",
      resize: "none",
      quality: 85,
      accept: "image/heic,image/heif,.heic,.heif," + ACCEPT_ALL,
      action: "Convert",
      heic: true,
    },
    faq: [
      PRIVACY_FAQ,
      {
        q: "Why doesn't HEIC work in Chrome, Edge or Firefox?",
        a: "This tool uses the browser's own image decoder, and only Safari can decode HEIC. Chrome, Edge and Firefox can't, so on Windows and Android the photos can't be opened here.",
      },
      {
        q: "How else can I get JPG photos from my iPhone?",
        a: "In Settings → Camera → Formats, choose \"Most Compatible\" to take JPG photos. When you pick photos from an iPhone in a browser's file picker, iOS usually converts them to JPG automatically. On a Mac, Preview can export HEIC as JPG.",
      },
      {
        q: "Is the photo's location removed?",
        a: "Yes, with \"Remove metadata\" on (the default), the GPS location, date and camera details are not copied to the JPG.",
      },
    ],
  },
  {
    slug: "remove-exif",
    name: "Remove EXIF",
    title: "Remove EXIF data from photos online – GPS, camera, date | Shrinkr",
    description:
      "Remove EXIF metadata such as GPS location, camera model, serial number and date from JPEG, PNG, WebP and HEIC photos, without re-compressing. Free, in your browser.",
    h1: "Remove EXIF metadata",
    intro:
      "Remove the GPS location, date, camera model, serial number and other metadata from photos before you share them. The image itself is not re-compressed, so quality stays exactly the same. Images are processed in your browser and never uploaded.",
    steps: ["Add photos. The metadata found in each one is listed.", "Click \"Remove metadata\".", "Download the clean photos, one by one or as a ZIP file."],
    preset: { ...BASE, mode: "strip", action: "Remove metadata" },
    faq: [
      PRIVACY_FAQ,
      EXIF_FAQ,
      {
        q: "Is the image quality changed?",
        a: "No. Only the metadata blocks are removed from the file; the image data is copied byte for byte. The color profile and the orientation are kept so the photo looks the same.",
      },
      {
        q: "Which formats are supported?",
        a: "JPEG, PNG, WebP, HEIC and AVIF. HEIC metadata can be removed in any browser, because the image doesn't need to be decoded.",
      },
      {
        q: "Do social networks remove EXIF data?",
        a: "Many large networks remove it from public posts, but email, chat apps sending \"files\", cloud drives, forums and marketplaces often keep it. Removing it yourself is the safe option.",
      },
    ],
  },
  {
    slug: "image-metadata-viewer",
    name: "Metadata viewer",
    title: "Image metadata viewer – view EXIF and GPS location online | Shrinkr",
    description:
      "See the EXIF metadata in a photo: GPS location, date taken, camera, lens, serial number and software. Free, in your browser, no uploads.",
    h1: "View image metadata",
    intro:
      "See what a photo reveals before you share it: the GPS location, date taken, camera and lens, serial number, software and more. Nothing is changed. Images are read in your browser and never uploaded.",
    steps: ["Add one or more photos.", "Read the metadata found in each one, with a map link for the GPS location.", "To remove it, use the EXIF remover."],
    preset: { ...BASE, mode: "view", action: "View" },
    faq: [
      PRIVACY_FAQ,
      EXIF_FAQ,
      {
        q: "Why does my photo have no GPS location?",
        a: "The location is saved only when location access is on for the camera app. Many apps and websites also remove it when you share or upload a photo, and screenshots never have one.",
      },
      {
        q: "Which formats can be read?",
        a: "JPEG, PNG, WebP, HEIC, AVIF and GIF, in any browser.",
      },
    ],
  },
];

export function toolBySlug(slug: string): Tool | undefined {
  return TOOLS.find((t) => t.slug === slug);
}

/** Tools shown in the header navigation, in order. */
export const NAV_SLUGS = ["compress-image", "resize-image", "convert-to-webp", "remove-exif", "image-metadata-viewer"];
