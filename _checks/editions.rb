# frozen_string_literal: true

# Run after a production build. No network access needed.
require 'json'
require 'nokogiri'
require 'uri'

Dir.chdir(File.expand_path('../_site', __dir__))

def load_page(url)
  path = URI(url).path.delete_prefix('/')
  path += 'index.html' if path.empty? || path.end_with?('/')
  Nokogiri::HTML5.parse(File.read(path), nil, 'UTF-8')
end

def require_match(actual, expected, where)
  return if actual == expected

  raise "#{where}: expected #{expected.inspect}, got #{actual.inspect}"
end

def edition(lang, prefix, feed)
  stories = JSON.parse(File.read("#{prefix}articles.json"))
  urls = stories.map { |post| post.fetch('url') }
  require_match(urls.uniq, urls, "#{lang} duplicate articles")
  archive = load_page("/#{prefix}archive/").css('main li a').map { |link| link['href'] }
  require_match(archive, urls, "#{lang} archive")
  xml = Nokogiri::XML(File.read(feed)) { |config| config.strict.nonet }
  entries = xml.remove_namespaces!.xpath('//entry/id').map { |entry| URI(entry.text).path }
  require_match(entries, urls.take(20), feed)

  stories.to_h do |post|
    url = post.fetch('url')
    page = load_page(url)
    require_match(page.at_css('html')['lang'], lang, url)
    require_match(URI(page.at_css('link[rel=canonical]')['href']).path, url, url)
    ids = page.css('[id]').map { |tag| tag['id'] }
    require_match(ids.uniq, ids, "#{url} duplicate ids")
    targets = Array(post['lookup']).map(&:first) + Array(post['exhibits']).map { |e| e['at'] }
    require_match(targets - ids, [], "#{url} missing anchors")
    [url, [page, post]]
  end
end

cn = edition('zh-CN', '', 'zh/feed.xml')
en = edition('en', 'en/', 'en/feed.xml')
require_match(cn.size, en.size, 'edition sizes')
raise 'No published articles' if cn.empty?

[[cn, en, 'en'], [en, cn, 'zh-CN']].each do |from, to, lang|
  from.each do |url, (page, post)|
    link = page.at_css("link[rel=alternate][hreflang='#{lang}']")
    other = URI(link['href']).path
    pair, translation = to.fetch(other)
    require_match(post['otherTitle'], translation['title'], url)
    require_match(post['date'], translation['date'], url)
    require_match(page.css('a.language').map { |a| a['href'] }.uniq, [other], url)
    require_match(pair.at_css('a.language')['href'], url, "#{other} return link")
    require_match(page.css('article [id]').map { |a| a['id'] }.sort,
                  pair.css('article [id]').map { |a| a['id'] }.sort, "#{url} anchors")
    require_match(page.css('article pre').map(&:text), pair.css('article pre').map(&:text), "#{url} code")
    require_match(page.css('article figure').size, pair.css('article figure').size, "#{url} figures")
  end
end

puts "#{cn.size} article pairs checked, including both archives, search indexes and feeds."
