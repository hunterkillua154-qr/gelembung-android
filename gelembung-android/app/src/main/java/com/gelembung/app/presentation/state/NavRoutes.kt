package com.gelembung.app.presentation.state

object NavRoutes {
    const val SPLASH = "splash"
    const val ONBOARDING = "onboarding"
    const val HOME = "home"
    const val BUBBLES = "bubbles"
    const val ADD_BUBBLE = "add_bubble"
    const val EDIT_BUBBLE = "edit_bubble/{bubbleId}"
    const val SETTINGS = "settings"
    const val ABOUT = "about"

    fun editBubble(bubbleId: Long): String = "edit_bubble/$bubbleId"
}
