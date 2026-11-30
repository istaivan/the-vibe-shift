#include "VibePlatformSubsystem.h"
bool UVibePlatformSubsystem::UnlockAchievement(FName AchievementId)
{
	UE_LOG(LogTemp, Log, TEXT("Vibe ach unlock: %s backend=%d"), *AchievementId.ToString(), (int32)Backend);
	return true;
}
void UVibePlatformSubsystem::SaveRun(int32 Score, int32 Wave, int32 Stars, int32 Yuga)
{
	UE_LOG(LogTemp, Log, TEXT("Vibe save score=%d wave=%d stars=%d yuga=%d"), Score, Wave, Stars, Yuga);
}
