import {expect,test} from '@playwright/test';

test('tribal portraits and city preview follow the selected ruler',async({page})=>{
 await page.goto('/');
 const choices=page.locator('.war-council .tribe-row button');
 await expect(choices).toHaveCount(6);
 const portraits=new Set<string>();
 for(const choice of await choices.all()){
  await choice.click();
  await expect(choice).toHaveAttribute('aria-pressed','true');
  const portrait=choice.locator('.dynasty-portrait');
  await expect(portrait).toHaveCSS('background-size','cover');
  const image=await portrait.evaluate(el=>getComputedStyle(el).backgroundImage);
  portraits.add(image);
  await expect(page.locator('.dynasty-hero')).toHaveCSS('background-image',image);
 }
 expect(portraits.size).toBe(6);
 await page.getByRole('button',{name:'View city'}).click();
 await expect(page.locator('.home-scene img').last()).toHaveAttribute('src',/humans\.webp$/);
 await expect(page.locator('.home-menu')).toBeHidden();
 await page.getByRole('button',{name:'Return to menu'}).click();
 await expect(choices.last()).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'View city'}).click();
 await page.keyboard.press('Escape');
 await expect(page.locator('.home-menu')).toBeVisible();
});
