'use client'

import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { CustomEase } from 'gsap/CustomEase'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'

gsap.registerPlugin(useGSAP, CustomEase, ScrollTrigger, SplitText)

// One easing family for the whole site.
CustomEase.create('wing.out', '0.16, 1, 0.3, 1') // entrances: fast start, long glide
CustomEase.create('wing.inOut', '0.77, 0, 0.175, 1') // things that travel on screen

export { gsap, ScrollTrigger, SplitText, useGSAP }
