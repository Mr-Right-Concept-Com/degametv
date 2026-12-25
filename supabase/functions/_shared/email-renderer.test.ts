import { assertEquals } from "jsr:@std/assert@1";
import { htmlToPlainText, renderEmailTemplateString } from "./email-renderer.ts";
Deno.test("email renderer escapes variable HTML",()=>{assertEquals(renderEmailTemplateString("<p>{{name}}</p>",{name:"<script>alert(1)</script>"}),"<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>");});
Deno.test("email renderer removes false conditional blocks",()=>{assertEquals(renderEmailTemplateString("A{{#if code}}B {{code}}{{/if}}C",{code:""}),"AC");});
Deno.test("email renderer renders truthy conditional blocks",()=>{assertEquals(renderEmailTemplateString("{{#if code}}Code {{code}}{{/if}}",{code:"123"}),"Code 123");});
Deno.test("email renderer blanks missing variables",()=>{assertEquals(renderEmailTemplateString("Hello {{first_name}}",{}),"Hello ");});
Deno.test("HTML fallback becomes readable plain text",()=>{assertEquals(htmlToPlainText("<h1>Hello</h1><p>World<br>Again</p>"),"Hello\n World\nAgain");});
