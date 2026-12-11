import { listProducts } from "@/lib/catalog";
import { PIXEL_ART_NAMES } from "@/lib/pixel-art";
import { createProduct, saveProduct, uploadProductPhoto } from "../actions";
import { ProductImage } from "@/components/PixelArt";

type Props = { searchParams: Promise<{ saved?: string; error?: string }> };

const major = (minor: number) => (minor / 100).toString();

export default async function AdminProducts({ searchParams }: Props) {
  const { saved, error } = await searchParams;
  const products = await listProducts({ includeInactive: true });

  return (
    <div className="space-y-4">
      {error && (
        <p className="rounded-xl bg-[#fff2f2] p-4 text-[14px] text-[#b00000]">
          {(
            {
              slug: "A product with that URL slug already exists.",
              name: "Please give the product a name.",
              nofile: "Choose a photo to upload first.",
              type: "Photos must be JPG, PNG, WebP, GIF or AVIF.",
              size: "That photo is larger than 5 MB.",
            } as Record<string, string>
          )[error]
          }
        </p>
      )}
      <p className="text-[14px] text-mute">
        Prices are entered in normal units (e.g. 120 = ৳120). Click a product to edit it. Image can be a built-in pixel
        art (<span className="font-pixel text-[11px]">{PIXEL_ART_NAMES.map((n) => `pixel:${n}`).join(", ")}</span>) or
        any photo URL.
      </p>

      {products.map((p) => {
        const stock = p.variants.reduce((n, v) => n + v.stock, 0);
        return (
          <details key={p.id} id={p.slug} open={saved === p.slug} className="group scroll-mt-20 rounded-[22px] bg-white">
            <summary className="flex cursor-pointer list-none items-center gap-4 p-5">
              <div className="h-14 w-14 shrink-0 rounded-xl bg-cloud">
                <ProductImage image={p.image} alt="" className="h-full w-full" />
              </div>
              <div className="flex-1">
                <p className="text-[17px] font-semibold">
                  {p.name}{" "}
                  {!p.active && <span className="ml-2 rounded-full bg-cloud px-2 py-0.5 text-[11px] text-mute">Hidden</span>}
                  {p.featured && <span className="ml-2 rounded-full bg-[#eaf3ff] px-2 py-0.5 text-[11px] text-accent">Featured</span>}
                </p>
                <p className="text-[13px] text-mute">
                  {p.variants.length} options · {stock} in stock · /product/{p.slug}
                </p>
              </div>
              {saved === p.slug && <span className="text-[13px] text-[#008009]">✓ Saved</span>}
              <span className="text-faint transition-transform group-open:rotate-90">›</span>
            </summary>

            <form action={saveProduct} className="space-y-6 border-t border-line p-5 sm:p-6">
              <input type="hidden" name="id" value={p.id} />
              <div className="grid gap-4 md:grid-cols-2">
                <Input label="Name" name="name" defaultValue={p.name} />
                <Input label="Tagline" name="tagline" defaultValue={p.tagline} />
                <Input label="Image" name="image" defaultValue={p.image} />
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Tile style</label>
                    <select name="theme" defaultValue={p.theme} className="field">
                      <option value="light">Light</option>
                      <option value="dark">Dark</option>
                    </select>
                  </div>
                  <Input label="Sort order" name="sortOrder" type="number" defaultValue={String(p.sortOrder)} />
                </div>
                <div className="md:col-span-2">
                  <label className="label">Description</label>
                  <textarea name="description" defaultValue={p.description} rows={3} className="field" />
                </div>
                <div className="md:col-span-2">
                  <label className="label">Highlights (one per line)</label>
                  <textarea name="highlights" defaultValue={p.highlights.join("\n")} rows={4} className="field" />
                </div>
              </div>
              <div className="flex gap-6 text-[15px]">
                <label className="flex items-center gap-2">
                  <input type="checkbox" name="active" defaultChecked={p.active} className="h-4 w-4 accent-[#0071e3]" /> Visible in
                  store
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" name="featured" defaultChecked={p.featured} className="h-4 w-4 accent-[#0071e3]" />{" "}
                  Featured on home page
                </label>
              </div>

              <div className="overflow-x-auto">
                <table className="table-clean min-w-[760px]">
                  <thead>
                    <tr>
                      <th>Option name</th>
                      <th>SKU</th>
                      <th>Price</th>
                      <th>Was (opt.)</th>
                      <th>Stock</th>
                      <th>Sort</th>
                      <th>On</th>
                      <th>Delete</th>
                    </tr>
                  </thead>
                  <tbody>
                    {p.variants.map((v) => (
                      <tr key={v.id}>
                        <td>
                          <input name={`v_${v.id}_name`} defaultValue={v.name} className="field py-2 text-[14px]" />
                        </td>
                        <td>
                          <input name={`v_${v.id}_sku`} defaultValue={v.sku} className="field w-36 py-2 text-[13px]" />
                        </td>
                        <td>
                          <input name={`v_${v.id}_price`} type="number" step="0.01" min="0" defaultValue={major(v.price)} className="field w-24 py-2 text-[14px]" />
                        </td>
                        <td>
                          <input
                            name={`v_${v.id}_compare`}
                            type="number"
                            step="0.01"
                            min="0"
                            defaultValue={v.compareAtPrice ? major(v.compareAtPrice) : ""}
                            className="field w-24 py-2 text-[14px]"
                          />
                        </td>
                        <td>
                          <input name={`v_${v.id}_stock`} type="number" min="0" defaultValue={v.stock} className="field w-20 py-2 text-[14px]" />
                        </td>
                        <td>
                          <input name={`v_${v.id}_sort`} type="number" defaultValue={v.sortOrder} className="field w-16 py-2 text-[14px]" />
                        </td>
                        <td>
                          <input type="checkbox" name={`v_${v.id}_active`} defaultChecked={v.active} className="h-4 w-4 accent-[#0071e3]" />
                        </td>
                        <td>
                          <input type="checkbox" name={`v_${v.id}_delete`} className="h-4 w-4 accent-[#e30000]" />
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-cloud/50">
                      <td>
                        <input name="new_name" placeholder="+ New option" className="field py-2 text-[14px]" />
                      </td>
                      <td>
                        <input name="new_sku" placeholder="SKU" className="field w-36 py-2 text-[13px]" />
                      </td>
                      <td>
                        <input name="new_price" type="number" step="0.01" min="0" placeholder="0" className="field w-24 py-2 text-[14px]" />
                      </td>
                      <td />
                      <td>
                        <input name="new_stock" type="number" min="0" placeholder="0" className="field w-20 py-2 text-[14px]" />
                      </td>
                      <td colSpan={3} />
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="flex justify-end">
                <button className="btn-primary">Save {p.name}</button>
              </div>
            </form>
            <form action={uploadProductPhoto} className="flex flex-wrap items-center gap-3 border-t border-line p-5 sm:px-6">
              <input type="hidden" name="id" value={p.id} />
              <span className="text-[14px] font-semibold">Product photo</span>
              <input
                type="file"
                name="photo"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                className="text-[14px] file:mr-3 file:rounded-full file:border-0 file:bg-cloud file:px-4 file:py-2 file:text-[14px]"
              />
              <button className="btn-secondary btn-sm">Upload &amp; use</button>
              <span className="text-[12px] text-faint">
                Square photo on a plain background looks best. To go back to pixel art, set Image to pixel:{p.slug}.
              </span>
            </form>
          </details>
        );
      })}

      <details className="rounded-[22px] bg-white">
        <summary className="cursor-pointer list-none p-5 text-[17px] font-semibold text-accent">+ Add a new product</summary>
        <form action={createProduct} className="grid gap-4 border-t border-line p-5 sm:p-6 md:grid-cols-2">
          <Input label="Name" name="name" required />
          <Input label="URL slug (optional)" name="slug" placeholder="e.g. arduino-uno" />
          <Input label="Tagline" name="tagline" />
          <Input label="Image" name="image" placeholder="pixel:breadboard or https://…" />
          <div className="md:col-span-2">
            <label className="label">Description</label>
            <textarea name="description" rows={3} className="field" />
          </div>
          <p className="text-[13px] text-mute md:col-span-2">
            New products start hidden. After creating, add options with price and stock, then tick “Visible in store”.
          </p>
          <div className="md:col-span-2">
            <button className="btn-primary">Create product</button>
          </div>
        </form>
      </details>
    </div>
  );
}

function Input({ label, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <div>
      <label className="label">{label}</label>
      <input className="field" {...props} />
    </div>
  );
}
