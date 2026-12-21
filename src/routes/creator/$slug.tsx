²×hº×.¶Ø^•«-ãM4¡ı|×Ê×¬t."}</p></section>
              {storefront && <section className="rounded-xl border p-4 sm:col-span-2" aria-label="Verified seller disclosures">
                <h2 className="font-medium">Verified seller</h2>
                <p className="mt-2 text-sm font-semibold">{storefront.legal_seller_name}</p>
                {storefront.contact_email && <p className="mt-1 text-sm"><a className="underline" href={"mailto:" + storefront.contact_email}>{storefront.contact_email}</a></p>}
                {storefront.return_policy && <div className="mt-4"><h3 className="text-sm font-medium">Returns and cancellations</h3><p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{storefront.return_policy}</p></div>}
                {storefront.terms_of_sale && <div className="mt-4"><h3 className="text-sm font-medium">Terms of sale</h3><p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{storefront.terms_of_sale}</p></div>}
              </section>}
              {storefrontUnavailable && <p role="alert" className="text-sm text-muted-foreground">Seller disclosures are temporarily unavailable.</p>}
              <section className="rounded-xl border p-4 sm:col-span-2"><h2 className="font-medium">Published content</h2>
                {contentState === "loading" ? <p role="status" className="mt-2 text-sm text-muted-foreground">Loading published titlesâ€¦</p>
                  : contentState === "unavailable" ? <p role="alert" className="mt-2 text-sm text-muted-foreground">Published titles could not be loaded. Page identity and follow state remain available.</p>
                  : publishedContent.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">No published titles are available on this Page yet.</p>
                  : <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{publishedContent.map((item) => <a key={item.id} href={"/content/" + encodeURIComponent(item.id)} className="group overflow-hidden rounded-xl border transition-colors hover:border-primary/50">
                    {item.poster_url ? <img src={item.poster_url} alt="" loading="lazy" className="aspect-video w-full object-cover" /> : <div className="aspect-video bg-muted" aria-hidden="true" />}
                    <div className="p-3"><p className="font-medium group-hover:text-primary">{item.title}</p><p className="mt-1 text-xs capitalize text-muted-foreground">{item.type?.replaceAll("_", " ") ?? "Published content"}{item.duration ? " Â· " + item.duration + " min" : ""}</p>{item.description && <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{item.description}</p>}</div>
                  </a>)}</div>}
              </section>
              <section className="rounded-xl border p-4"><h2 className="font-medium">Community</h2><p className="mt-1 text-sm text-muted-foreground">Follow this Page to keep it in your DeGame audience list.</p></section>
            </div>}
          </div>
        </div>
      </section>
    </main>
  );
}
