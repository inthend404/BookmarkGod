<script>
  import Icon from './Icon.svelte';
  import { faviconUrl, getHostname } from '../lib/url.js';

  let { site, category, headingLevel = 3, onedit } = $props();
  let failedSrc = $state('');

  const iconSrc = $derived(site.icon || faviconUrl(site.url));
  const showFallback = $derived(!iconSrc || failedSrc === iconSrc);
  const host = $derived(getHostname(site.url));
  const initial = $derived((site.name.trim()[0] ?? '?').toUpperCase());
</script>

<article class="site-card" style="--accent: {category.color}">
  <a
    class="site-link"
    href={site.url}
    target="_blank"
    rel="noopener noreferrer"
  >
    <div class="site-top">
      <span class="site-icon" aria-hidden="true">
        {#if showFallback}
          <span class="site-fallback">{initial}</span>
        {:else}
          <img
            src={iconSrc}
            alt=""
            decoding="async"
            onerror={() => (failedSrc = iconSrc)}
          />
        {/if}
      </span>
      <div class="site-heading">
        <svelte:element this={`h${headingLevel}`} class="site-name" title={site.name}>
          {site.name}
        </svelte:element>
        <span>{host}</span>
      </div>
    </div>
    <p class={['site-desc', !site.description && 'is-empty']}>
      {site.description || '这个网站还没有添加简介。'}
    </p>
    <div class="site-foot">
      <span class="site-category">
        <span class="category-dot"></span>
        {category.name}
      </span>
      <span class="visit">
        访问网站
        <Icon name="north_east" size={15} />
      </span>
    </div>
  </a>
  <button
    type="button"
    class="site-edit"
    onclick={() => onedit(site)}
    aria-label={`编辑 ${site.name}`}
    title="编辑网站"
  >
    <Icon name="edit" size={17} />
  </button>
</article>

<style>
  .site-card {
    --accent-ink: color-mix(in srgb, var(--accent) 55%, var(--text));
    position: relative;
    min-width: 0;
    background: var(--surface);
    border: 1px solid var(--outline);
    border-radius: 22px;
    box-shadow: var(--shadow-card);
    transition:
      transform 0.22s cubic-bezier(0.2, 0, 0, 1),
      box-shadow 0.22s ease,
      border-color 0.22s ease;
  }

  .site-card:hover {
    transform: translateY(-3px);
    border-color: color-mix(in srgb, var(--accent) 32%, var(--outline));
    box-shadow:
      0 18px 36px -20px color-mix(in srgb, var(--accent) 28%, rgba(32, 33, 36, 0.3)),
      0 4px 12px -4px rgba(32, 33, 36, 0.06);
  }

  .site-link {
    display: flex;
    flex-direction: column;
    min-height: 172px;
    padding: 20px;
    color: inherit;
    text-decoration: none;
    border-radius: 22px;
  }

  .site-link:focus-visible {
    outline: 3px solid color-mix(in srgb, var(--accent) 55%, white);
    outline-offset: 2px;
  }

  .site-top {
    display: flex;
    align-items: center;
    gap: 13px;
    min-width: 0;
  }

  .site-icon {
    display: grid;
    place-items: center;
    flex: 0 0 52px;
    width: 52px;
    height: 52px;
    overflow: hidden;
    background: #fff;
    border: 1px solid var(--outline);
    border-radius: 16px;
    box-shadow:
      0 1px 2px rgba(60, 64, 67, 0.05),
      inset 0 0 0 1px rgba(255, 255, 255, 0.7);
    transition: transform 0.22s cubic-bezier(0.2, 0, 0, 1);
  }

  .site-card:hover .site-icon {
    transform: scale(1.04) rotate(-2deg);
  }

  .site-icon img {
    width: 30px;
    height: 30px;
    object-fit: contain;
  }

  .site-fallback {
    display: grid;
    place-items: center;
    width: 100%;
    height: 100%;
    background: color-mix(in srgb, var(--accent) 11%, white);
    color: var(--accent-ink);
    font-family: var(--font-display);
    font-size: 21px;
    font-weight: 600;
    line-height: 1;
  }

  .site-heading {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
    padding-right: 32px;
  }

  .site-heading :global(.site-name) {
    margin: 0;
    overflow: hidden;
    color: var(--text);
    font-family: var(--font-display);
    font-size: 16px;
    font-weight: 600;
    line-height: 1.35;
    letter-spacing: -0.012em;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .site-heading span {
    overflow: hidden;
    color: var(--text-tertiary);
    font-size: 12px;
    line-height: 1.3;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .site-desc {
    display: -webkit-box;
    min-height: 41px;
    margin: 15px 0 0;
    overflow: hidden;
    color: var(--text-secondary);
    font-size: 13px;
    line-height: 1.62;
    text-wrap: balance;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }

  .site-desc.is-empty {
    color: var(--text-tertiary);
  }

  .site-foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-top: auto;
    padding-top: 15px;
  }

  .site-category {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    overflow: hidden;
    color: var(--text-tertiary);
    font-size: 12px;
    line-height: 1.4;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .category-dot {
    flex: 0 0 6px;
    width: 6px;
    height: 6px;
    background: var(--accent);
    border-radius: 50%;
  }

  .visit {
    display: inline-flex;
    align-items: center;
    flex: 0 0 auto;
    gap: 4px;
    height: 28px;
    padding: 0 9px 0 11px;
    color: var(--text-secondary);
    font-size: 12px;
    font-weight: 500;
    line-height: 1;
    background: var(--surface-muted);
    border-radius: 999px;
    transition:
      color 0.2s ease,
      background-color 0.2s ease,
      transform 0.2s ease;
  }

  .site-card:hover .visit {
    color: var(--accent-ink);
    background: color-mix(in srgb, var(--accent) 10%, white);
  }

  .site-card:hover .visit :global(.icon) {
    transform: translate(1px, -1px);
  }

  .visit :global(.icon) {
    transition: transform 0.2s ease;
  }

  .site-edit {
    position: absolute;
    top: 17px;
    right: 16px;
    z-index: 2;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    color: var(--text-tertiary);
    background: transparent;
    border: 0;
    border-radius: 10px;
    cursor: pointer;
    transition:
      color 0.18s ease,
      background-color 0.18s ease,
      transform 0.18s ease;
  }

  .site-edit:hover {
    color: var(--accent-ink);
    background: color-mix(in srgb, var(--accent) 10%, white);
    transform: translateY(-1px);
  }

  .site-edit:focus-visible {
    outline: 3px solid color-mix(in srgb, var(--accent) 45%, white);
    outline-offset: 1px;
  }

  @media (max-width: 560px) {
    .site-link {
      min-height: 166px;
      padding: 18px;
    }

    .site-edit {
      top: 15px;
      right: 14px;
    }
  }
</style>
