#pragma once
#include "CoreMinimal.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "VibePlatformSubsystem.generated.h"
UENUM(BlueprintType)
enum class EVibeBackend : uint8 { None, Steam, GooglePlay };
UCLASS()
class VIBESHIFT_API UVibePlatformSubsystem : public UGameInstanceSubsystem
{
	GENERATED_BODY()
public:
	UPROPERTY(EditAnywhere, BlueprintReadWrite) EVibeBackend Backend = EVibeBackend::None;
	UFUNCTION(BlueprintCallable, Category="Vibe|Platform") void SetBackend(EVibeBackend InBackend) { Backend = InBackend; }
	UFUNCTION(BlueprintCallable, Category="Vibe|Platform") bool UnlockAchievement(FName AchievementId);
	UFUNCTION(BlueprintCallable, Category="Vibe|Platform") void SaveRun(int32 Score, int32 Wave, int32 Stars, int32 Yuga);
};
