package com.beautifulnature.app

import android.os.Bundle
import android.net.Uri
import android.graphics.Color
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.*
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.viewpager2.widget.ViewPager2
import androidx.recyclerview.widget.RecyclerView
import com.bumptech.glide.Glide
import com.google.android.gms.ads.AdRequest
import com.google.android.gms.ads.MobileAds
import com.google.android.gms.ads.rewarded.RewardedAd
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback
import com.google.android.gms.ads.LoadAdError
import com.google.android.gms.ads.FullScreenContentCallback
import com.google.android.gms.ads.AdError
import com.google.android.ump.ConsentInformation
import com.google.android.ump.ConsentRequestParameters
import com.google.android.ump.UserMessagingPlatform
import org.json.JSONObject
import org.json.JSONArray
import java.net.HttpURLConnection
import java.net.URL
import java.util.UUID
import java.util.concurrent.Executors

data class NaturePhoto(val id: String, val name: String)

class MainActivity : AppCompatActivity() {
    private val endpoint = "https://cloud.appwrite.io/v1"
    private val projectId = "watchloop-ads"
    private val bucketId = "nature-gallery"
    private val rewardedTestAdUnitId = "ca-app-pub-3940256099942544/5224354917"
    private val executor = Executors.newSingleThreadExecutor()
    private lateinit var pager: ViewPager2
    private lateinit var status: TextView
    private lateinit var adapter: PhotoAdapter
    private val photos = mutableListOf<NaturePhoto>()
    private var lastAdPromptPage = -1
    private var rewardedAd: RewardedAd? = null
    private lateinit var consentInformation: ConsentInformation

    private val picker = registerForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        if (uri != null) uploadPhoto(uri)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        buildUi()
        loadPhotos()
        prepareConsentAndAds()
    }

    private fun buildUi() {
        val root = FrameLayout(this).apply { setBackgroundColor(Color.rgb(8, 20, 12)) }
        pager = ViewPager2(this).apply { orientation = ViewPager2.ORIENTATION_VERTICAL }
        adapter = PhotoAdapter()
        pager.adapter = adapter
        root.addView(pager, FrameLayout.LayoutParams(-1, -1))
        val top = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL; setPadding(18, 18, 18, 12) }
        val title = TextView(this).apply { text = "Beautiful Nature"; textSize = 21f; setTextColor(Color.WHITE); typeface = android.graphics.Typeface.DEFAULT_BOLD }
        top.addView(title, LinearLayout.LayoutParams(0, -2, 1f))
        val upload = Button(this).apply {
            text = "＋ Upload"
            setTextColor(Color.WHITE)
            setBackgroundTintList(android.content.res.ColorStateList.valueOf(Color.rgb(35, 112, 57)))
            setOnClickListener { picker.launch("image/*") }
        }
        top.addView(upload)
        root.addView(top, FrameLayout.LayoutParams(-1, -2, Gravity.TOP))
        status = TextView(this).apply { text = "Loading nature photos…"; textSize = 15f; gravity = Gravity.CENTER; setTextColor(Color.WHITE); setPadding(28, 20, 28, 20) }
        root.addView(status, FrameLayout.LayoutParams(-1, -2, Gravity.CENTER))
        setContentView(root)
        pager.registerOnPageChangeCallback(object : ViewPager2.OnPageChangeCallback() {
            override fun onPageSelected(position: Int) {
                super.onPageSelected(position)
                if (position > 0 && position % 3 == 0 && position != lastAdPromptPage) {
                    lastAdPromptPage = position
                    showOptionalAdPrompt()
                }
            }
        })
    }

    private fun headers(conn: HttpURLConnection) {
        conn.setRequestProperty("X-Appwrite-Project", projectId)
        conn.setRequestProperty("Accept", "application/json")
    }

    private fun loadPhotos() {
        status.visibility = View.VISIBLE
        status.text = "Loading nature photos…"
        executor.execute {
            try {
                val url = URL("$endpoint/storage/buckets/$bucketId/files?queries%5B%5D=limit(100)")
                val conn = (url.openConnection() as HttpURLConnection).apply { requestMethod = "GET"; connectTimeout = 15000; readTimeout = 20000 }
                headers(conn)
                val body = conn.inputStream.bufferedReader().use { it.readText() }
                conn.disconnect()
                val array = JSONObject(body).optJSONArray("files") ?: JSONArray()
                val result = mutableListOf<NaturePhoto>()
                for (i in 0 until array.length()) {
                    val item = array.getJSONObject(i)
                    if (item.optString("mimeType").startsWith("image/")) result.add(NaturePhoto(item.optString("\$id"), item.optString("name")))
                }
                runOnUiThread {
                    photos.clear(); photos.addAll(result); adapter.notifyDataSetChanged()
                    status.visibility = if (photos.isEmpty()) View.VISIBLE else View.GONE
                    status.text = if (photos.isEmpty()) "No photos yet. Tap ＋ Upload to add the first nature picture." else ""
                }
            } catch (e: Exception) {
                runOnUiThread { status.visibility = View.VISIBLE; status.text = "Could not load photos. Check your internet and try again." }
            }
        }
    }

    private fun uploadPhoto(uri: Uri) {
        status.visibility = View.VISIBLE
        status.text = "Uploading picture…"
        executor.execute {
            try {
                val mime = contentResolver.getType(uri) ?: "image/jpeg"
                if (!mime.startsWith("image/")) throw Exception("Please choose an image.")
                val bytes = contentResolver.openInputStream(uri)?.use { it.readBytes() } ?: throw Exception("Cannot read selected image.")
                if (bytes.size > 10 * 1024 * 1024) throw Exception("Image must be 10 MB or smaller.")
                val ext = when (mime.lowercase()) { "image/png" -> "png"; "image/webp" -> "webp"; "image/gif" -> "gif"; else -> "jpg" }
                val boundary = "NatureBoundary" + UUID.randomUUID().toString().replace("-", "")
                val fileId = UUID.randomUUID().toString().replace("-", "").take(32)
                val conn = (URL("$endpoint/storage/buckets/$bucketId/files").openConnection() as HttpURLConnection).apply {
                    requestMethod = "POST"; doOutput = true; connectTimeout = 20000; readTimeout = 30000
                    setRequestProperty("X-Appwrite-Project", projectId)
                    setRequestProperty("Content-Type", "multipart/form-data; boundary=$boundary")
                }
                val out = conn.outputStream
                fun part(value: String) { out.write(value.toByteArray(Charsets.UTF_8)) }
                part("--$boundary\r\nContent-Disposition: form-data; name=\"fileId\"\r\n\r\n$fileId\r\n")
                part("--$boundary\r\nContent-Disposition: form-data; name=\"file\"; filename=\"nature.$ext\"\r\nContent-Type: $mime\r\n\r\n")
                out.write(bytes)
                part("\r\n--$boundary--\r\n")
                out.flush(); out.close()
                val code = conn.responseCode
                val response = (if (code in 200..299) conn.inputStream else conn.errorStream).bufferedReader().use { it.readText() }
                conn.disconnect()
                if (code !in 200..299) throw Exception("Upload failed ($code).")
                runOnUiThread { status.visibility = View.VISIBLE; status.text = "Photo uploaded! Refreshing…"; loadPhotos() }
            } catch (e: Exception) {
                runOnUiThread { status.visibility = View.VISIBLE; status.text = e.message ?: "Upload failed. Please try again." }
            }
        }
    }

    private fun prepareConsentAndAds() {
        consentInformation = UserMessagingPlatform.getConsentInformation(this)
        val params = ConsentRequestParameters.Builder().build()
        consentInformation.requestConsentInfoUpdate(this, params, {
            UserMessagingPlatform.loadAndShowConsentFormIfRequired(this) {
                if (consentInformation.canRequestAds()) initializeAds()
            }
        }, {
            if (consentInformation.canRequestAds()) initializeAds()
        })
    }

    private fun initializeAds() { MobileAds.initialize(this) { loadRewardedAd() } }

    private fun loadRewardedAd() {
        RewardedAd.load(this, rewardedTestAdUnitId, AdRequest.Builder().build(), object : RewardedAdLoadCallback() {
            override fun onAdLoaded(ad: RewardedAd) { rewardedAd = ad }
            override fun onAdFailedToLoad(error: LoadAdError) { rewardedAd = null }
        })
    }

    private fun showOptionalAdPrompt() {
        if (isFinishing || isDestroyed) return
        androidx.appcompat.app.AlertDialog.Builder(this)
            .setTitle("Support Beautiful Nature")
            .setMessage("Would you like to watch an optional ad?")
            .setPositiveButton("Watch ad") { _, _ -> showRewardedAd() }
            .setNegativeButton("Not now") { dialog, _ -> dialog.dismiss() }
            .show()
    }

    private fun showRewardedAd() {
        val ad = rewardedAd
        if (ad == null) {
            Toast.makeText(this, "Ad is not available right now. Keep enjoying the photos.", Toast.LENGTH_SHORT).show()
            loadRewardedAd()
            return
        }
        ad.fullScreenContentCallback = object : FullScreenContentCallback() {
            override fun onAdDismissedFullScreenContent() { rewardedAd = null; loadRewardedAd() }
            override fun onAdFailedToShowFullScreenContent(error: AdError) { rewardedAd = null; loadRewardedAd() }
        }
        ad.show(this) { /* SDK completion callback only; browsing is never locked. */ }
    }

    override fun onDestroy() { executor.shutdown(); super.onDestroy() }

    private inner class PhotoAdapter : RecyclerView.Adapter<PhotoHolder>() {
        override fun getItemCount() = photos.size
        override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): PhotoHolder {
            val image = ImageView(parent.context).apply { layoutParams = ViewGroup.LayoutParams(-1, -1); scaleType = ImageView.ScaleType.CENTER_CROP }
            return PhotoHolder(image)
        }
        override fun onBindViewHolder(holder: PhotoHolder, position: Int) {
            val photo = photos[position]
            val imageUrl = "$endpoint/storage/buckets/$bucketId/files/" + photo.id + "/preview?width=1200&height=1800&quality=85"
            Glide.with(holder.image).load(imageUrl).into(holder.image)
        }
    }
    private class PhotoHolder(val image: ImageView) : RecyclerView.ViewHolder(image)
}