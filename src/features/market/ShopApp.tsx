import * as React from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { ImagePlus, Package, Plus, Search, X } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { CopyButton } from '@/components/common/CopyButton'
import { DeleteDialog } from '@/components/common/DeleteDialog'
import { Field, FormDialog } from '@/components/common/FormDialog'
import { RowActions } from '@/components/common/ResourceTable'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useDeleteProduct, useProducts, useSaveProduct } from '@/hooks/useMarket'
import { t } from '@/i18n'
import { canEditProducts } from '@/lib/roles'
import { formatMoney } from '@/lib/utils'
import { isUploadableImage, optionalAmount } from '@/lib/validation'
import { getErrorMessage, getImageUrl } from '@/services/api'
import { useAuthStore } from '@/store/authStore'
import type { Product } from '@/types'
import { AppDialog, QueryState } from './AppDialog'

const SHOP_URL = 'https://kotibam.uz/shop'
const MAX_IMAGES = 10

export function ShopApp({ onClose }: { onClose: () => void }) {
  const user = useAuthStore((state) => state.user)
  const canEdit = canEditProducts(user?.role)
  const products = useProducts()
  const remove = useDeleteProduct()
  const [search, setSearch] = React.useState('')
  const [form, setForm] = React.useState<{ product?: Product } | null>(null)
  const [deleting, setDeleting] = React.useState<{ item: Product; name: string } | null>(null)

  const words = search.trim().toLowerCase()
  const found = products.data?.filter((product) => product.name.toLowerCase().includes(words))
  const [name, text] = t.market.apps.shop

  return (
    <AppDialog title={name} description={text} onClose={onClose} className="max-w-4xl">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-48 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label={t.shop.searchPlaceholder}
            placeholder={t.shop.searchPlaceholder}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="pl-9"
          />
        </div>
        {user && <CopyButton text={`${SHOP_URL}/${user.companyId}`} label={t.shop.link} message={t.shop.linkCopied} />}
        {canEdit && (
          <Button onClick={() => setForm({})}>
            <Plus className="h-4 w-4" /> {t.shop.new}
          </Button>
        )}
      </div>
      {!canEdit && <p className="mb-4 rounded-lg bg-muted px-3 py-2 text-sm">{t.shop.readOnly}</p>}
      <QueryState query={products} />
      {found?.length === 0 && (
        <p className="py-10 text-center text-sm text-muted-foreground">{words ? t.shop.notFound : t.shop.empty}</p>
      )}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {found?.map((product) => (
          <li key={product.id} className="overflow-hidden rounded-lg border">
            <div className="grid aspect-[4/3] place-items-center bg-muted text-muted-foreground">
              {product.img[0] ? (
                <img src={getImageUrl(product.img[0])} alt="" loading="lazy" className="h-full w-full object-cover" />
              ) : (
                <Package className="h-8 w-8" aria-hidden="true" />
              )}
            </div>
            <div className="flex items-start gap-1 p-3">
              <div className="min-w-0 flex-1 text-sm">
                <p className="truncate font-medium" title={product.name}>
                  {product.name}
                </p>
                <p>{product.price ? formatMoney(product.price) : t.shop.free}</p>
                {product.desc && <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{product.desc}</p>}
              </div>
              {canEdit && (
                <RowActions
                  onEdit={() => setForm({ product })}
                  onDelete={() => setDeleting({ item: product, name: product.name })}
                />
              )}
            </div>
          </li>
        ))}
      </ul>
      {form && <ProductForm product={form.product} onClose={() => setForm(null)} />}
      <DeleteDialog mutation={remove} title={t.shop.deleteTitle} target={deleting} onClose={() => setDeleting(null)} />
    </AppDialog>
  )
}

const schema = z.object({ name: z.string().trim().min(1, t.errors.name), price: optionalAmount, desc: z.string().trim() })

interface NewImage {
  file: File
  url: string
}

function ProductForm({ product, onClose }: { product?: Product; onClose: () => void }) {
  const save = useSaveProduct()
  const [kept, setKept] = React.useState(product?.img ?? [])
  const [added, setAdded] = React.useState<NewImage[]>([])
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: product?.name ?? '', price: product?.price?.toString() ?? '', desc: product?.desc ?? '' },
  })

  // The previews live until the form closes.
  const urls = React.useRef<string[]>([])
  React.useEffect(() => () => urls.current.forEach((url) => URL.revokeObjectURL(url)), [])

  const count = kept.length + added.length
  const addFiles = (files: File[]) => {
    const images = files.filter(isUploadableImage).slice(0, MAX_IMAGES - count)
    if (images.length < files.length) toast.error(t.shop.imageRule)
    const next = images.map((file) => ({ file, url: URL.createObjectURL(file) }))
    urls.current.push(...next.map(({ url }) => url))
    setAdded([...added, ...next])
  }

  const onSubmit = handleSubmit((values) => {
    const form = new FormData()
    form.append('name', values.name)
    form.append('desc', values.desc)
    form.append('price', values.price || '0')
    if (product) for (const image of kept.length > 0 ? kept : ['']) form.append('keepImages', image)
    for (const { file } of added) form.append('images', file)
    save.mutate(
      { id: product?.id, form },
      {
        onSuccess: () => {
          toast.success(product ? t.shop.updated : t.shop.added)
          onClose()
        },
        onError: (error) => toast.error(getErrorMessage(error)),
      }
    )
  })

  return (
    <FormDialog title={product ? t.shop.edit : t.shop.new} isPending={save.isPending} onSubmit={onSubmit} onClose={onClose}>
      <Field id="product-name" label={t.shop.name} error={errors.name?.message}>
        <Input id="product-name" aria-invalid={!!errors.name} {...register('name')} />
      </Field>
      <Field id="product-price" label={t.shop.price} error={errors.price?.message}>
        <Input id="product-price" inputMode="numeric" placeholder="0" aria-invalid={!!errors.price} {...register('price')} />
      </Field>
      <Field id="product-desc" label={t.shop.description} wide>
        <Textarea id="product-desc" rows={3} {...register('desc')} />
      </Field>
      <Field id="product-images" label={t.shop.images} hint={t.shop.imageRule} wide>
        <ul className="flex flex-wrap gap-2">
          {kept.map((image) => (
            <Thumbnail key={image} src={getImageUrl(image)} onRemove={() => setKept(kept.filter((item) => item !== image))} />
          ))}
          {added.map((image) => (
            <Thumbnail key={image.url} src={image.url} onRemove={() => setAdded(added.filter((item) => item !== image))} />
          ))}
          {count < MAX_IMAGES && (
            <li>
              <label className="grid h-20 w-20 cursor-pointer place-items-center rounded-lg border border-dashed text-muted-foreground hover:border-primary hover:text-primary has-focus-visible:ring-2 has-focus-visible:ring-ring">
                <ImagePlus className="h-5 w-5" aria-hidden="true" />
                <input
                  id="product-images"
                  type="file"
                  multiple
                  accept="image/jpeg,image/png"
                  aria-label={t.shop.addImage}
                  className="sr-only"
                  onChange={({ target }) => {
                    addFiles(Array.from(target.files ?? []))
                    target.value = ''
                  }}
                />
              </label>
            </li>
          )}
        </ul>
      </Field>
    </FormDialog>
  )
}

function Thumbnail({ src, onRemove }: { src: string; onRemove: () => void }) {
  return (
    <li className="relative">
      <img src={src} alt="" className="h-20 w-20 rounded-lg border object-cover" />
      <button
        type="button"
        aria-label={t.shop.removeImage}
        onClick={onRemove}
        className="absolute -top-1.5 -right-1.5 rounded-full border bg-popover p-1 shadow-sm hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <X className="h-3 w-3" />
      </button>
    </li>
  )
}
