# Foldout

[Open Foldout](https://slicky-0000.github.io/foldout/) · A zine studio by Josiah Uy

Design a zine, read it as a 3D flipbook, or print a booklet with trim lines, fold guides and stitch or staple marks. The interface uses [Google Sans](licenses/google-sans.txt).

## Design tools

Select a booklet, then drag a page, use the arrow keys or turn on Auto flip. Press Escape to return to the shelf. Use Edit a copy to start a project from a template. Open Layers to select an item behind another layer.

- Elements → Pattern studio has 32 original vector recipes, favorites, live controls and SVG export. Use Import SVG to bring a personal drawing or a [Book of Shapes](https://bookofshapes.com/) SVG or ZIP into a zine. Foldout does not distribute that site's catalog. See its [licence](https://bookofshapes.com/license).
- Grid → Layout merges cells by dragging, arranges photos and adds optional guides. Grid → Artwork layers shapes, text and photo-based screens. Apply captures the chosen frame. Guides are editor-only.
- Select a photo → Edit photo & cutout to crop, flip, straighten, tune color, change the background, or apply frames, filters and print effects. Reopen it to adjust the original or reset. Linked pages share edits.

## My zines

Open [Foldout](https://slicky-0000.github.io/foldout/) to browse local projects. Click a cover to open the flipbook directly on the shelf, choose Edit to resume work, or use its menu to rename, duplicate, back up or delete the zine. Click Foldout in the editor to return home. New zines, imported files and received drafts each get their own ID. The previous single draft and any transfer backup migrate on first use.

On desktop Chrome or Edge, choose **Choose folder** on My zines or **File → Save folder** in the editor. Grant read and write access to a dedicated private directory. Foldout copies existing zines and library images and saves subsequent changes to Zines and Photos. Wait for the folder sync to complete before clearing site data. Choose that same parent directory to recover the library. Disk files are retained on browser deletion and may be restored on reconnect. Projects and images are unencrypted on your drive.

GitHub Pages hosts the editor. Foldout keeps a local IndexedDB cache, with page positions in localStorage. Before connecting a folder or if permission is lost, edits are browser-only. Clearing site data removes browser-only edits. Save editable copy downloads a project on devices without folder access.

## Sharing

Share encrypts the rendered pages and title in your browser and sends an unlisted record to Pastefy with a five-day expiry. The QR opens read.html on GitHub Pages. The link fragment contains the key, so anyone with it can read and copy the edition. Readers can download an animated video. Expiry cannot recall saved copies. Earlier links retain their original hosting and expiry.

Includes Unsplash photography, Lucide, jsPDF, QR rendering, embedded WebAssembly and local fonts. See the embedded notices and licenses folder.

Created by Josiah Uy. The creator portrait is used for the Foldout credit.

Photos → Upload from phone opens a single-use QR pairing session. Leave the editor open and check both pairing codes. PeerJS provides signaling. Browser-to-browser WebRTC requires a compatible network. Try the same Wi-Fi if pairing fails.

Phone transfers use [PeerJS](https://github.com/peers/peerjs) 1.5.5 under the [MIT license](licenses/peer.txt).

## Photos and elements

My uploads stores local and accepted QR imports in IndexedDB on this device. Browser data can be cleared. Keep your originals. Replace photo reuses the existing frame and fits the entire image. Use Original ratio to resize the frame to the photo. The Elements panel includes editable vector graphics, frames and patterns.

## Continue on another device

Open File → Continue on another device on your computer. Choose Send this draft to my phone or Receive my phone draft here. Scan the QR with your phone in the same browser profile you use to edit. Check the pairing code, then confirm Send draft on the source and Open and edit on the destination. Keep the code private. This transfers an editable copy, including photos placed on pages. Repeat to move later edits back. The destination saves each transfer as a separate project in My zines. A phone that opens QR links in a different browser can use Copy phone link instead.

## Photo batches

Open Photos → Upload from phone. Scan once and select up to 30 pictures. Choose which to place together, or add the batch to the Photos panel. All accepted uploads remain in My uploads in this browser. Transfer payloads are limited to 100 MiB after encoding.

## Background removal

In Photos, select a photo and open Edit photo & cutout → Cutout. Choose General for salient subjects or Portrait for people. The browser loads the selected weights on demand, runs inference in a Web Worker, and refines the mask with an edge-aware filter. No photo is sent to a segmentation service.

- General uses [U²-Net](https://github.com/xuebinqin/U-2-Net) by Xuebin Qin and colleagues, compact [U²-NetP ONNX export via rembg](https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx), [Apache 2.0](licenses/u2net.txt).
- Portrait uses [MODNet](https://github.com/ZHKKKe/MODNet) by Zhanghan Ke and colleagues, [FP16 ONNX export by Xenova](https://huggingface.co/Xenova/modnet/blob/main/onnx/model_fp16.onnx), [Apache 2.0](licenses/modnet.txt).
- [ONNX Runtime Web 1.22.0](https://github.com/microsoft/onnxruntime/tree/v1.22.0) by Microsoft, [MIT](licenses/ort.txt), [third-party notices](licenses/notices.txt).

## Landscape and two-page photos

Choose Landscape under Layouts to browse 22 original wide designs, or use Paper size → Page orientation to switch the entire issue. A layout in the other orientation asks before switching the book. Existing layers are scaled together and centered. Undo restores the previous state.

Use Photos → Two-page photo, or select a photo and choose Span two pages. Choose an interior pair, drag the crop to keep details off the fold, and place the picture. The halves share the same crop. Select either side to adjust or replace both. Separating or moving pages apart breaks the link.

For a wide paper booklet, use Booklet and enable fold and cut marks. Trim the horizontal margins before folding. A stitched or stapled booklet reserves the configured inside margin. A single-sheet mini zine keeps its original eight panel folds and fits landscape artwork within the panels.

Design references include [Mixbook's photo layouts](https://www.mixbook.com/inspiration/8-photo-book-layouts-ideas-w-mixbook-editor-guide), [Artifact Uprising's softcover guide](https://www.artifactuprising.com/photography-tips/softcover-designs) and [photobook sequencing on Luminous Landscape](https://luminous-landscape.com/sequencing-part-i/).

## Xanti Typewriter

Choose Text → Typewriter → Xanti Typewriter. Foldout checks for an installed copy and lets you import your licensed OTF, TTF, WOFF or WOFF2 file privately. The file name must contain Xanti. The font is stored in this browser, separate from the project. Editable copies on another device need their own local font. Courier Prime is shown if Xanti is missing. No CAST font files are distributed in this repository. See [CAST](https://www.c-a-s-t.com/typefaces/xanti-typewriter/) for the typeface and licensing options.
