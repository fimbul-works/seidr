# 1. Pervasive Reactive ARIA & data-* Boilerplate & 2. Core Seidr assignProp Multi-CamelCase ARIA Footgun & Low Utility Adoption

I searched online for the sources of truth on ARIA attributes and element properties, and I compiled my findings here:

## aria-docs/aria-attrs.js

This contains a list of all 52 ARIA attributes, their type, what Element prop they correspond to, and other usable information. The good news is that we can easily compile the list of the attributes where kebab-case and camelCase differ in formatting, and thus find the exceptions to the rule:

- If the type is "idrrefs" and the prop ends with *Element or *Elements, we could technically allow passing Element(s) with an "id" attribute to fill the aria tag correctly

- We can compile a new type into `packages/seidr/src/element/types.ts` that lists all of the kebab-case ARIA attributes AND their accepted values! A quick script that parses through the object and generates a new TypeScript file should be a peace of cake.

## aria-docs/aria-roles.js

This file contains all the HTML elements that acceept a particular ARIA attribs, and what other ARIA attribs go along with it, and which are prohibited.

## aria-docs/arria-mixin.ts

This is the canonical ARIAMixin interface list, just for reference.

# 3. Core Seidr createComponent 1-Argument Signature Trap

The component's single argument props is by design, as the 2nd argument "identifier" is supplied by a parent component to help with unique ID generation, like the List-component passes that child's kay, which is used in the ID generation.

## 3.1 Accordion

I thoroughly checked the entire Accordion component, file-by-file, line-by-line, and fixed all of the `as any` casts. I did notice that the `createComponent` function was used incorrectly, with the factory function being the first as always, but the 2nd parameter is an identifier passed by a parent component, like the List. Accordion already had the "items" prop, which are effectively it's childen - so I removed the erronous children parameter.

Note: if a component needs to have actual childen of it's own, the way List and other built-in components is structured is that they are a function that returns the constructed component, and any children are passed via other parameters, and thus injected into the scope.

## 3.2 AlertDialog

AlertDialog seems to be OK. I fixed type definitions and removed all `as any` casts.

## 3.3 Breadcrumbs

I added the missing data-part=Root to the root element, and removed the same erroneous children pattern found in Accordion.

