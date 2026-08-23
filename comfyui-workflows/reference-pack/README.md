# Private reference-pack contract

The files under `momo/`, `style/`, and `reference-manifest.json` are local,
permanent production references. They are intentionally excluded from public
Git until a human confirms ownership, consent, and publication rights.

This repository expects the following local layout after the private reference
pack has been restored or generated:

```text
reference-pack/
├── reference-manifest.json
├── momo/
│   ├── momo_detail_sheet.jpg
│   ├── momo_turnaround.jpg
│   ├── momo_master_full.jpg
│   ├── momo_face_identity.jpg
│   ├── momo_front_identity.jpg
│   ├── momo_side_identity.jpg
│   ├── momo_back_identity.jpg
│   ├── momo_glasses_detail.jpg
│   └── momo_hairclip_detail.jpg
└── style/
    ├── ygl_brand_board.jpg
    ├── ygl_product_still_life.jpg
    ├── ygl_momo_standing_poster.jpg
    └── ygl_momo_breaktime_poster.jpg
```

Generate the pack with `scripts/build_reference_pack.py` by passing explicit
private source directories. The generated manifest uses relative file names
and stable source labels rather than local filesystem paths.

Public release of the images requires a separate human decision. Their local
presence and successful workflow execution do not establish publication rights.
