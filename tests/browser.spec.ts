import {test,expect} from '@playwright/test'
test('HR and EN',async({browser})=>{
 const a=await browser.newPage(),b=await browser.newPage()
 await Promise.all([a.goto('http://127.0.0.1:4174'),b.goto('http://127.0.0.1:4174')])
 await b.locator('#lang').click()
 await expect(b.locator('footer')).toContainText('Connected')
 await expect(a.locator('footer')).toContainText('Povezano')
 const old=await a.locator('aside small').innerText()
 await a.locator('#roll').click()
 await expect(a.locator('aside small')).not.toHaveText(old)
 await expect(b.locator('aside small')).toHaveText(old.replace('Bacanje','Roll').replace(/\d+$/,n=>String(Number(n)+1)))
 await expect(b.locator('strong')).toHaveText(await a.locator('strong').innerText())
})
